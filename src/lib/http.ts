import "server-only";

export class UpstreamError extends Error {
  constructor(
    message: string,
    public status: 502 | 504 = 502,
  ) {
    super(message);
    this.name = "UpstreamError";
  }
}

type UpstreamInit = {
  method?: "GET" | "POST";
  headers?: Record<string, string>;
  body?: unknown;
  timeoutMs?: number;
};

export type UpstreamResult = {
  status: number;
  ok: boolean;
  text: string;
  json: unknown;
};

/** Every upstream call goes through here: no-store, a hard timeout, and
    network failures normalised to 502/504 without leaking request details. */
export async function upstream(
  url: string,
  { method = "GET", headers = {}, body, timeoutMs = 10_000 }: UpstreamInit = {},
): Promise<UpstreamResult> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body:
        body === undefined
          ? undefined
          : typeof body === "string"
            ? body
            : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError")
    ) {
      throw new UpstreamError("The service took too long to respond.", 504);
    }
    throw new UpstreamError("The service is unreachable right now.", 502);
  }

  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: res.status, ok: res.ok, text, json };
}

/** Breadth-first search for a key anywhere in a JSON value. */
export function deepFind(value: unknown, key: string): unknown {
  const queue: unknown[] = [value];
  let guard = 0;
  while (queue.length > 0 && guard++ < 5000) {
    const current = queue.shift();
    if (current && typeof current === "object") {
      if (!Array.isArray(current) && key in current) {
        const found = (current as Record<string, unknown>)[key];
        if (found !== undefined && found !== null && found !== "") return found;
      }
      for (const child of Object.values(current)) {
        if (child && typeof child === "object") queue.push(child);
      }
    }
  }
  return undefined;
}

export function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function firstString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
}

export function upstreamMessage(json: unknown, fallback: string) {
  const record = asRecord(json);
  return (
    firstString(
      record.errorText,
      record.errorMessage,
      record.error,
      record.message,
    ) || fallback
  );
}

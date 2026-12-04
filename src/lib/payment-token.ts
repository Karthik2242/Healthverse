import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export type PaymentTokenPayload = {
  orderId: string;
  /** Paise. */
  amount: number;
  backUrl: string;
  productId: string;
  cityId: string;
  mobile: string;
  email: string;
  beneficiaryId: string;
  exp: number;
};

const ONE_HOUR_MS = 60 * 60 * 1000;

export function requireApiKey() {
  const key = process.env.HEALTHVERSE_API_KEY;
  if (!key) {
    throw new Error("Missing environment variable: HEALTHVERSE_API_KEY. Add it in the project's Vars.");
  }
  return key;
}

function sign(data: string) {
  return createHmac("sha256", requireApiKey()).update(data).digest("base64url");
}

export function createPaymentToken(payload: Omit<PaymentTokenPayload, "exp">) {
  const body = Buffer.from(
    JSON.stringify({ ...payload, exp: Date.now() + ONE_HOUR_MS }),
  ).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function verifyPaymentToken(token: string): PaymentTokenPayload | null {
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  const expected = Buffer.from(sign(body));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (typeof payload?.exp !== "number" || payload.exp < Date.now()) return null;
    return payload as PaymentTokenPayload;
  } catch {
    return null;
  }
}

/** A relative, same-site path: "/x" but never "//host" or "/\host". */
export function safeReturnPath(value: unknown, fallback = "/") {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  return value.split("#")[0] || fallback;
}

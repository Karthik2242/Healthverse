import "server-only";
import { cookies } from "next/headers";

export const AUTH_COOKIE = "redirect";
export const SERVER_TOKEN_COOKIE = "mbServerToken";
export const PM_ENTITY_COOKIE = "pmEntityId";
export const CITY_COOKIE = "hv_city";

const THIRTY_DAYS = 60 * 60 * 24 * 30;

export function isProduction() {
  const vercelEnv = process.env.VERCEL_ENV;
  return vercelEnv ? vercelEnv === "production" : process.env.NODE_ENV === "production";
}

export type Session = {
  authToken?: string;
  serverToken?: string;
  pmEntityId?: string;
};

/**
 * Cookies first. Outside production only, the preview fallback headers
 * (x-mb-*) fill in what the iframe failed to store. Production ignores them.
 */
export async function getSession(request?: Request): Promise<Session> {
  const jar = await cookies();
  const session: Session = {
    authToken: jar.get(AUTH_COOKIE)?.value || undefined,
    serverToken: jar.get(SERVER_TOKEN_COOKIE)?.value || undefined,
    pmEntityId: jar.get(PM_ENTITY_COOKIE)?.value || undefined,
  };
  if (request && !isProduction()) {
    session.authToken ||= request.headers.get("x-mb-redirect") || undefined;
    session.serverToken ||= request.headers.get("x-mb-server-token") || undefined;
    session.pmEntityId ||= request.headers.get("x-mb-pm-entity") || undefined;
  }
  return session;
}

/** Same rule for an HTML form post, which cannot carry custom headers. */
export function devSessionFromForm(form: FormData): Session {
  if (isProduction()) return {};
  const get = (name: string) => {
    const value = form.get(name);
    return typeof value === "string" && value ? value : undefined;
  };
  return {
    authToken: get("x-mb-redirect"),
    serverToken: get("x-mb-server-token"),
    pmEntityId: get("x-mb-pm-entity"),
  };
}

function serialize(name: string, value: string, maxAge: number, partitioned: boolean) {
  return [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    `Max-Age=${maxAge}`,
    "HttpOnly",
    "Secure",
    "SameSite=None",
    partitioned ? "Partitioned" : "",
  ]
    .filter(Boolean)
    .join("; ");
}

export function sessionCookieHeaders(tokens: Required<Pick<Session, "authToken">> & Session) {
  const headers: string[] = [serialize(AUTH_COOKIE, tokens.authToken, THIRTY_DAYS, true)];
  if (tokens.serverToken) {
    headers.push(serialize(SERVER_TOKEN_COOKIE, tokens.serverToken, THIRTY_DAYS, true));
  }
  if (tokens.pmEntityId) {
    headers.push(serialize(PM_ENTITY_COOKIE, tokens.pmEntityId, THIRTY_DAYS, true));
  }
  return headers;
}

export function clearSessionCookieHeaders() {
  return [AUTH_COOKIE, SERVER_TOKEN_COOKIE, PM_ENTITY_COOKIE].flatMap((name) => [
    serialize(name, "", 0, true),
    serialize(name, "", 0, false),
  ]);
}

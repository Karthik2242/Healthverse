import { NextResponse } from "next/server";
import { clearSessionCookieHeaders } from "@/lib/session";

export const preferredRegion = "bom1";

function withClearedCookies(response: NextResponse) {
  for (const cookie of clearSessionCookieHeaders()) {
    response.headers.append("Set-Cookie", cookie);
  }
  return response;
}

export async function POST() {
  return withClearedCookies(NextResponse.json({ loggedIn: false }));
}

export async function GET(request: Request) {
  return withClearedCookies(NextResponse.redirect(new URL("/", request.url), 303));
}

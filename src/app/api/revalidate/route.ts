import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { CACHE_TAGS } from "@/lib/data";

export const preferredRegion = "bom1";

function matches(given: string, expected: string) {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) return jsonError(500, "REVALIDATE_SECRET is not configured.");
  const given = request.headers.get("x-revalidate-secret") ?? "";
  if (!matches(given, secret)) return jsonError(401, "Unauthorized");

  for (const tag of CACHE_TAGS) revalidateTag(tag, { expire: 0 });
  return NextResponse.json({ revalidated: CACHE_TAGS });
}

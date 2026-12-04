import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { getUserProfile } from "@/lib/medibuddy";
import { getSession } from "@/lib/session";

export const preferredRegion = "bom1";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { authToken } = await getSession(request);
  if (!authToken) return jsonError(401, "Please log in to continue.");

  const result = await getUserProfile(authToken);
  if (result.status === "unauthorized") return jsonError(401, "Your session has expired. Please log in again.");
  if (result.status === "unavailable") return jsonError(502, "We couldn't load your profile right now.");

  const { userId, uuid, pmEntityId } = result.profile;
  return NextResponse.json({ userId, uuid, pmEntityId });
}

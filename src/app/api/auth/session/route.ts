import { NextResponse } from "next/server";
import { getUserProfile } from "@/lib/medibuddy";
import { getSession } from "@/lib/session";

export const preferredRegion = "bom1";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { authToken } = await getSession(request);
  if (!authToken) return NextResponse.json({ loggedIn: false });

  const result = await getUserProfile(authToken);
  if (result.status === "unauthorized") {
    return NextResponse.json({ loggedIn: false, expired: true });
  }
  if (result.status === "unavailable") {
    return NextResponse.json({ loggedIn: true, user: null });
  }
  const { userId, uuid, pmEntityId } = result.profile;
  return NextResponse.json({ loggedIn: true, user: { userId, uuid, pmEntityId } });
}

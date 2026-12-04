import { NextResponse } from "next/server";
import { jsonError, readJson, routeError } from "@/lib/api";
import { addBeneficiary, fetchBeneficiaries, istMidnightIso } from "@/lib/medibuddy";
import { PHONE_PATTERN } from "@/lib/pricing";
import { getSession } from "@/lib/session";

export const preferredRegion = "bom1";
export const dynamic = "force-dynamic";

const LOGIN_REQUIRED = "Please log in to continue.";

export async function GET(request: Request) {
  const { authToken } = await getSession(request);
  if (!authToken) return jsonError(401, LOGIN_REQUIRED);

  try {
    const result = await fetchBeneficiaries(authToken);
    if (result.status === "unauthorized") return jsonError(401, LOGIN_REQUIRED);
    return NextResponse.json({
      beneficiaries: result.beneficiaries.map(({ dobMs: _dob, ...rest }) => rest),
      relations: result.relations,
    });
  } catch (error) {
    return routeError(error);
  }
}

export async function POST(request: Request) {
  const { authToken } = await getSession(request);
  if (!authToken) return jsonError(401, LOGIN_REQUIRED);

  const body = await readJson(request);
  const name = typeof body.name === "string" ? body.name.trim().replace(/\s+/g, " ") : "";
  const mobile = typeof body.mobile === "string" ? body.mobile.trim() : "";
  const relationId = Number(body.relationId);
  const relationName = typeof body.relationName === "string" ? body.relationName.trim() : "";
  const gender = body.gender;
  const dobIso = typeof body.dob === "string" ? istMidnightIso(body.dob) : null;

  if (!name || name.length > 80) return jsonError(400, "Enter a name of up to 80 characters.");
  if (!PHONE_PATTERN.test(mobile)) return jsonError(400, "Enter a valid 10-digit mobile number.");
  if (!Number.isInteger(relationId) || !relationName) return jsonError(400, "Choose a relation.");
  if (gender !== "M" && gender !== "F") return jsonError(400, "Choose a gender.");
  if (!dobIso) return jsonError(400, "Enter a valid date of birth (DD-MM-YYYY).");

  try {
    const result = await addBeneficiary(authToken, {
      name,
      mobile,
      relationId,
      relationName,
      gender,
      dobIso,
    });
    if (result.status === "unauthorized") return jsonError(401, LOGIN_REQUIRED);
    if (result.status === "rejected") return jsonError(422, result.message);
    return NextResponse.json({ maid: result.maid });
  } catch (error) {
    return routeError(error);
  }
}

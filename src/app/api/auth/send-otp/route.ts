import { NextResponse } from "next/server";
import { jsonError, readJson, routeError } from "@/lib/api";
import { sendOtp } from "@/lib/medibuddy";
import { PHONE_PATTERN } from "@/lib/pricing";

export const preferredRegion = "bom1";

export async function POST(request: Request) {
  const body = await readJson(request);
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  if (!PHONE_PATTERN.test(phone)) {
    return jsonError(400, "Enter a valid 10-digit mobile number.");
  }
  const recaptchaToken =
    typeof body.recaptchaToken === "string" && body.recaptchaToken ? body.recaptchaToken : null;

  try {
    const result = await sendOtp(phone, recaptchaToken);
    if (!result.ok) return jsonError(400, result.message);
    return NextResponse.json({ otpDataId: result.otpDataId });
  } catch (error) {
    return routeError(error);
  }
}

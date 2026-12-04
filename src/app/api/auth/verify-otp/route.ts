import { NextResponse } from "next/server";
import { jsonError, readJson, routeError } from "@/lib/api";
import { verifyOtp } from "@/lib/medibuddy";
import { PHONE_PATTERN } from "@/lib/pricing";
import { isProduction, sessionCookieHeaders } from "@/lib/session";

export const preferredRegion = "bom1";

export async function POST(request: Request) {
  const body = await readJson(request);
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const otp = typeof body.otp === "string" ? body.otp.trim() : "";
  const otpDataId = body.otpDataId;

  if (!PHONE_PATTERN.test(phone)) return jsonError(400, "Enter a valid 10-digit mobile number.");
  if (!/^\d{4,6}$/.test(otp)) return jsonError(400, "Enter the OTP sent to your phone.");
  if (typeof otpDataId !== "string" && typeof otpDataId !== "number") {
    return jsonError(400, "Please request a new OTP.");
  }

  try {
    const result = await verifyOtp(phone, otp, otpDataId);
    if (!result.ok) return jsonError(401, result.message);

    const response = NextResponse.json({
      loggedIn: true,
      ...(isProduction()
        ? {}
        : {
            devSession: {
              authToken: result.authToken,
              serverToken: result.serverToken,
              pmEntityId: result.pmEntityId,
            },
          }),
    });
    for (const cookie of sessionCookieHeaders({
      authToken: result.authToken,
      serverToken: result.serverToken ?? undefined,
      pmEntityId: result.pmEntityId ?? undefined,
    })) {
      response.headers.append("Set-Cookie", cookie);
    }
    return response;
  } catch (error) {
    return routeError(error);
  }
}

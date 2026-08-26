import { NextRequest, NextResponse } from "next/server";
import { emailVerifyCodeSchema } from "@/lib/auth/email-validation";
import {
  consumeVerificationCode,
  createSetupToken,
} from "@/lib/auth/verification-store";
import {
  authRateLimitResponse,
  checkAuthRateLimit,
  clearAuthRateLimit,
  getClientIp,
} from "@/lib/security/auth-rate-limit";
import { jsonError, readJsonBody } from "@/lib/security/api-guard";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);

  const bodyResult = await readJsonBody<unknown>(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = emailVerifyCodeSchema.safeParse(bodyResult.data);
  if (!parsed.success) return jsonError("Invalid verification code.");

  const { email, code } = parsed.data;

  const limited = checkAuthRateLimit({ action: "verifyCode", ip, email });
  if (!limited.allowed) {
    return authRateLimitResponse(limited.retryAfterSec, limited.reason);
  }

  const valid = await consumeVerificationCode(email, code);
  if (!valid) return jsonError("Incorrect or expired verification code.");

  clearAuthRateLimit({ action: "verifyCode", ip, email });

  const setupToken = await createSetupToken(email);
  return NextResponse.json({ setupToken });
}

import { NextRequest, NextResponse } from "next/server";
import { emailStartSchema } from "@/lib/auth/email-validation";
import { sendVerificationCodeEmail } from "@/lib/auth/email-send";
import {
  generateVerificationCode,
  storeVerificationCode,
} from "@/lib/auth/verification-store";
import {
  authRateLimitResponse,
  checkAuthRateLimit,
  getClientIp,
} from "@/lib/security/auth-rate-limit";
import { jsonError, readJsonBody } from "@/lib/security/api-guard";
import { getUserByEmail } from "@/lib/users/registry";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limited = checkAuthRateLimit({ action: "emailStart", ip });
  if (!limited.allowed) {
    return authRateLimitResponse(limited.retryAfterSec, limited.reason);
  }

  const bodyResult = await readJsonBody<unknown>(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = emailStartSchema.safeParse(bodyResult.data);
  if (!parsed.success) return jsonError("Enter a valid email address.");

  const email = parsed.data.email;
  const emailLimited = checkAuthRateLimit({ action: "emailStart", ip, email });
  if (!emailLimited.allowed) {
    return authRateLimitResponse(emailLimited.retryAfterSec, emailLimited.reason);
  }

  const existing = await getUserByEmail(email);

  if (existing?.passwordHash) {
    return NextResponse.json({ flow: "login" as const });
  }

  const code = generateVerificationCode();
  await storeVerificationCode(email, code);

  try {
    const delivery = await sendVerificationCodeEmail(email, code);
    return NextResponse.json({
      flow: "signup" as const,
      ...(delivery.devMode ? { devCode: code } : {}),
    });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Could not send verification code.",
      503,
    );
  }
}

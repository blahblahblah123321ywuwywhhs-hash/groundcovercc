import { NextRequest, NextResponse } from "next/server";
import { emailRegisterSchema } from "@/lib/auth/email-validation";
import { hashPassword, validatePasswordStrength } from "@/lib/auth/password";
import { consumeSetupToken } from "@/lib/auth/verification-store";
import {
  authRateLimitResponse,
  checkAuthRateLimit,
  getClientIp,
} from "@/lib/security/auth-rate-limit";
import { jsonError, readJsonBody } from "@/lib/security/api-guard";
import { registerEmailUser } from "@/lib/users/registry";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limited = checkAuthRateLimit({ action: "register", ip });
  if (!limited.allowed) {
    return authRateLimitResponse(limited.retryAfterSec, limited.reason);
  }

  const bodyResult = await readJsonBody<unknown>(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = emailRegisterSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Invalid registration details.";
    return jsonError(message);
  }

  const { email, setupToken, password } = parsed.data;
  const strengthError = validatePasswordStrength(password);
  if (strengthError) return jsonError(strengthError);

  const tokenValid = await consumeSetupToken(email, setupToken);
  if (!tokenValid) return jsonError("Your verification session expired. Request a new code.");

  const passwordHash = await hashPassword(password);
  const user = await registerEmailUser({ email, passwordHash });

  return NextResponse.json({
    ok: true,
    userId: user.id,
    email: user.email,
  });
}

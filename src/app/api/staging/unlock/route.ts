import { NextRequest, NextResponse } from "next/server";
import {
  authRateLimitResponse,
  checkAuthRateLimit,
  getClientIp,
  isStagingProtectionEnabled,
  isValidStagingAccessCookie,
  stagingAccessCookieValue,
  STAGING_ACCESS_COOKIE,
} from "@/lib/security/auth-rate-limit";
import { jsonError, readJsonBody } from "@/lib/security/api-guard";

export async function POST(request: NextRequest) {
  if (!isStagingProtectionEnabled()) {
    return jsonError("Staging protection is not enabled.", 404);
  }

  const ip = getClientIp(request.headers);
  const limited = checkAuthRateLimit({ action: "login", ip });
  if (!limited.allowed) {
    return authRateLimitResponse(limited.retryAfterSec, limited.reason);
  }

  const bodyResult = await readJsonBody<{ password?: string }>(request);
  if (!bodyResult.ok) return bodyResult.response;

  const password = bodyResult.data.password?.trim();
  const expected = process.env.STAGING_ACCESS_PASSWORD?.trim();
  if (!password || !expected || password !== expected) {
    return jsonError("Invalid staging password.", 401);
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(STAGING_ACCESS_COOKIE, await stagingAccessCookieValue(expected), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return response;
}

import { NextRequest, NextResponse } from "next/server";
import {
  authRateLimitResponse,
  checkAuthRateLimit,
  getClientIp,
} from "@/lib/security/auth-rate-limit";
import { jsonError, readJsonBody } from "@/lib/security/api-guard";
import {
  getPeoplePreviewPassword,
  peoplePreviewCookieValue,
  PEOPLE_PREVIEW_COOKIE,
} from "@/lib/security/people-preview-access";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limited = checkAuthRateLimit({ action: "login", ip });
  if (!limited.allowed) {
    return authRateLimitResponse(limited.retryAfterSec, limited.reason);
  }

  const bodyResult = await readJsonBody<{ password?: string }>(request);
  if (!bodyResult.ok) return bodyResult.response;

  const password = bodyResult.data.password?.trim();
  const expected = getPeoplePreviewPassword();
  if (!password || password !== expected) {
    return jsonError("Invalid preview password.", 401);
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(PEOPLE_PREVIEW_COOKIE, await peoplePreviewCookieValue(expected), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}

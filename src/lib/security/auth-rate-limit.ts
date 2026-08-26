import { createHash, timingSafeEqual } from "crypto";

interface AuthBucket {
  count: number;
  resetAt: number;
  lockedUntil: number;
}

const buckets = new Map<string, AuthBucket>();

const LIMITS = {
  login: { max: 5, windowMs: 15 * 60_000, lockMs: 30 * 60_000 },
  verifyCode: { max: 8, windowMs: 10 * 60_000, lockMs: 20 * 60_000 },
  emailStart: { max: 6, windowMs: 60 * 60_000, lockMs: 60 * 60_000 },
  register: { max: 8, windowMs: 60 * 60_000, lockMs: 30 * 60_000 },
} as const;

export type AuthRateLimitAction = keyof typeof LIMITS;

function bucketKey(action: AuthRateLimitAction, ip: string, email?: string): string {
  const normalizedEmail = email?.trim().toLowerCase();
  return normalizedEmail
    ? `${action}:email:${normalizedEmail}:ip:${ip}`
    : `${action}:ip:${ip}`;
}

function getBucket(key: string): AuthBucket {
  const existing = buckets.get(key);
  if (existing) return existing;
  const fresh: AuthBucket = { count: 0, resetAt: 0, lockedUntil: 0 };
  buckets.set(key, fresh);
  return fresh;
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || headers.get("x-real-ip")?.trim() || "unknown";
}

export function checkAuthRateLimit(input: {
  action: AuthRateLimitAction;
  ip: string;
  email?: string;
}): { allowed: true } | { allowed: false; retryAfterSec: number; reason: string } {
  const config = LIMITS[input.action];
  const key = bucketKey(input.action, input.ip, input.email);
  const bucket = getBucket(key);
  const now = Date.now();

  if (bucket.lockedUntil > now) {
    return {
      allowed: false,
      retryAfterSec: Math.ceil((bucket.lockedUntil - now) / 1000),
      reason: "Too many attempts. Try again later.",
    };
  }

  if (now >= bucket.resetAt) {
    bucket.count = 0;
    bucket.resetAt = now + config.windowMs;
    bucket.lockedUntil = 0;
  }

  if (bucket.count >= config.max) {
    bucket.lockedUntil = now + config.lockMs;
    return {
      allowed: false,
      retryAfterSec: Math.ceil(config.lockMs / 1000),
      reason: "Too many attempts. Try again later.",
    };
  }

  bucket.count += 1;
  return { allowed: true };
}

export function clearAuthRateLimit(input: {
  action: AuthRateLimitAction;
  ip: string;
  email?: string;
}): void {
  buckets.delete(bucketKey(input.action, input.ip, input.email));
}

export function authRateLimitResponse(retryAfterSec: number, reason: string) {
  return Response.json(
    { error: reason },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSec) },
    },
  );
}

export function stagingAccessCookieValue(password: string): string {
  return createHash("sha256").update(`groundcover-staging:${password}`).digest("hex");
}

export function isValidStagingAccessCookie(
  cookieValue: string | undefined,
  password: string | undefined,
): boolean {
  if (!cookieValue || !password) return false;
  const expected = stagingAccessCookieValue(password);
  try {
    return timingSafeEqual(Buffer.from(cookieValue), Buffer.from(expected));
  } catch {
    return false;
  }
}

export function isStagingProtectionEnabled(): boolean {
  const password = process.env.STAGING_ACCESS_PASSWORD?.trim();
  if (!password) return false;
  if (process.env.STAGING_PROTECTION === "true") return true;
  if (process.env.VERCEL_ENV === "preview") return true;
  return false;
}

export const STAGING_ACCESS_COOKIE = "gc-staging-access";

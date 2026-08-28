/** Edge-safe staging gate helpers (no Node.js `crypto` — middleware runs on Edge). */

export const STAGING_ACCESS_COOKIE = "gc-staging-access";

export function isStagingProtectionEnabled(): boolean {
  const password = process.env.STAGING_ACCESS_PASSWORD?.trim();
  if (!password) return false;
  if (process.env.STAGING_PROTECTION === "true") return true;
  if (process.env.VERCEL_ENV === "preview") return true;
  return false;
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new Uint8Array(new TextEncoder().encode(value));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function stagingAccessCookieValue(password: string): Promise<string> {
  return sha256Hex(`groundcover-staging:${password}`);
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

export async function isValidStagingAccessCookie(
  cookieValue: string | undefined,
  password: string | undefined,
): Promise<boolean> {
  if (!cookieValue || !password) return false;
  const expected = await stagingAccessCookieValue(password);
  return constantTimeEqual(cookieValue, expected);
}

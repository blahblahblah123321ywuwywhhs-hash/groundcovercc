/** Edge-safe people preview gate (hidden feature — not linked in nav). */

export const PEOPLE_PREVIEW_COOKIE = "gc-people-preview";

export function getPeoplePreviewPassword(): string {
  return process.env.PEOPLE_PREVIEW_PASSWORD?.trim() || "pineapples";
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new Uint8Array(new TextEncoder().encode(value));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function peoplePreviewCookieValue(password: string): Promise<string> {
  return sha256Hex(`groundcover-people-preview:${password}`);
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let index = 0; index < a.length; index += 1) {
    mismatch |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return mismatch === 0;
}

export async function isValidPeoplePreviewCookie(
  cookieValue: string | undefined,
  password?: string,
): Promise<boolean> {
  const resolved = password ?? getPeoplePreviewPassword();
  if (!cookieValue || !resolved) return false;
  const expected = await peoplePreviewCookieValue(resolved);
  return constantTimeEqual(cookieValue, expected);
}

export function isPeoplePreviewPath(pathname: string): boolean {
  return (
    pathname === "/people" ||
    pathname.startsWith("/people/") ||
    pathname.startsWith("/api/people/")
  );
}

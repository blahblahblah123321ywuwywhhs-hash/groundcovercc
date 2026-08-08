import type { Session } from "next-auth";

/** Resolve the signed-in email from session (Auth.js can omit user.email in edge middleware). */
export function getSessionEmail(
  session: Session | null | undefined,
  tokenEmail?: unknown,
): string | null {
  const fromUser = session?.user?.email?.trim().toLowerCase();
  if (fromUser) return fromUser;

  if (typeof tokenEmail === "string" && tokenEmail.trim()) {
    return tokenEmail.trim().toLowerCase();
  }

  return null;
}

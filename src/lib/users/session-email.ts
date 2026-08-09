import type { Session } from "next-auth";
import type { PlatformUser } from "./types";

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

export function resolveAccountEmail(
  session: Session | null | undefined,
  user?: PlatformUser | null,
  tokenEmail?: unknown,
): string | null {
  return (
    getSessionEmail(session, tokenEmail) ??
    user?.email?.trim().toLowerCase() ??
    null
  );
}

export function maskEmail(email: string | null): string | null {
  if (!email) return null;
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  if (local.length <= 2) return `${local[0]}*@${domain}`;
  return `${local.slice(0, 2)}…${local.slice(-1)}@${domain}`;
}

export function getAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return getAdminEmails().includes(email.toLowerCase());
}

/** Admins can access Rap Dev without Spotify approval (for testing / self-serve). */
export function canAccessRapDev(
  email: string | null | undefined,
  rapDevStatus?: string | null,
): boolean {
  if (isAdminEmail(email)) return true;
  return rapDevStatus === "approved";
}

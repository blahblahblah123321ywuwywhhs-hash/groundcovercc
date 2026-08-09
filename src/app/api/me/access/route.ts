import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { canAccessRapDev, getAdminEmails, isAdminEmail } from "@/lib/users/admin";
import { maskEmail, resolveAccountEmail } from "@/lib/users/session-email";
import { getUserById, upsertOAuthUser } from "@/lib/users/registry";
import { requireAuth } from "@/lib/security/api-guard";

export async function GET() {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const session = await auth();
  let user = await getUserById(authResult.session.userId);

  if (!user && session?.user?.email) {
    user = await upsertOAuthUser({
      id: authResult.session.userId,
      email: session.user.email,
      name: session.user.name,
      image: session.user.image,
    });
  }

  const sessionEmail = session?.user?.email?.trim().toLowerCase() ?? null;
  const registryEmail = user?.email?.trim().toLowerCase() ?? null;
  const email = resolveAccountEmail(session, user);
  const adminEmails = getAdminEmails();
  const isAdmin = isAdminEmail(email);

  let hint: string | null = null;
  if (adminEmails.length === 0) {
    hint = "ADMIN_EMAILS is not set on this server. Add it in Vercel Production env vars.";
  } else if (!email) {
    hint = "No email on your session. Sign out, then sign in again with Google.";
  } else if (!isAdmin) {
    hint = `Signed-in email (${maskEmail(email)}) is not listed in ADMIN_EMAILS on this server.`;
  }

  return NextResponse.json({
    email,
    sessionEmail,
    registryEmail,
    mode: session?.user?.mode ?? null,
    isAdmin,
    rapDevApproved: canAccessRapDev(email, user?.rapDevStatus),
    adminEmailsConfigured: adminEmails.length,
    rapDevStatus: user?.rapDevStatus ?? "none",
    hint,
  });
}

import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { canAccessRapDev, getAdminEmails, isAdminEmail } from "@/lib/users/admin";
import { getSessionEmail } from "@/lib/users/session-email";
import { getUserById } from "@/lib/users/registry";
import { requireAuth } from "@/lib/security/api-guard";

export async function GET() {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const session = await auth();
  const user = await getUserById(authResult.session.userId);
  const email = getSessionEmail(session);
  const adminEmails = getAdminEmails();

  return NextResponse.json({
    email,
    mode: session?.user?.mode ?? null,
    isAdmin: isAdminEmail(email),
    rapDevApproved: canAccessRapDev(email, user?.rapDevStatus),
    adminEmailsConfigured: adminEmails.length,
    rapDevStatus: user?.rapDevStatus ?? "none",
  });
}

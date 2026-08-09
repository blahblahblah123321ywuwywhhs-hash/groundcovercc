import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  ensureUserForSession,
  getUserByUsername,
  updateUser,
} from "@/lib/users/registry";
import {
  profilePatchSchema,
  serializeProfileUser,
} from "@/lib/profile/validation";
import { checkUsernameClaim, normalizeUsername } from "@/lib/profile/username";
import { getSessionEmail } from "@/lib/users/session-email";
import { jsonError, rateLimit, readJsonBody, requireAuth } from "@/lib/security/api-guard";

async function resolveProfileUser(userId: string) {
  const session = await auth();
  const email = getSessionEmail(session, session?.user?.email);
  return ensureUserForSession({
    userId,
    email,
    name: session?.user?.name ?? null,
    image: session?.user?.image ?? null,
  });
}

export async function GET() {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const user = await resolveProfileUser(authResult.session.userId);
  return NextResponse.json({ user: serializeProfileUser(user) });
}

export async function PATCH(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 20);
  if (limited) return limited;

  const bodyResult = await readJsonBody<unknown>(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = profilePatchSchema.safeParse(bodyResult.data);
  if (!parsed.success) return jsonError("Invalid profile update.");

  await resolveProfileUser(authResult.session.userId);

  if (parsed.data.username) {
    const normalized = normalizeUsername(parsed.data.username);
    const owner = await getUserByUsername(normalized);
    const claim = checkUsernameClaim({
      username: normalized,
      currentUserId: authResult.session.userId,
      ownerUserId: owner?.id ?? null,
    });

    if (claim.status === "claimed" || claim.status === "reserved") {
      return jsonError(claim.message, 409);
    }

    if (claim.status === "invalid") {
      return jsonError(claim.message, 400);
    }

    parsed.data.username = normalized;
  }

  const user = await updateUser(authResult.session.userId, parsed.data);
  if (!user) return jsonError("Could not save profile.", 500);

  return NextResponse.json({ user: serializeProfileUser(user) });
}

import { NextRequest, NextResponse } from "next/server";
import { getUserById, updateUser } from "@/lib/users/registry";
import {
  profilePatchSchema,
  serializeProfileUser,
} from "@/lib/profile/validation";
import { jsonError, rateLimit, readJsonBody, requireAuth } from "@/lib/security/api-guard";

export async function GET() {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const user = await getUserById(authResult.session.userId);
  if (!user) return jsonError("User not found.", 404);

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

  const user = await updateUser(authResult.session.userId, parsed.data);
  if (!user) return jsonError("User not found.", 404);

  return NextResponse.json({ user: serializeProfileUser(user) });
}

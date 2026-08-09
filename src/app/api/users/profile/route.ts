import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getUserById, updateUser } from "@/lib/users/registry";
import { jsonError, rateLimit, readJsonBody, requireAuth } from "@/lib/security/api-guard";

export async function GET() {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const user = await getUserById(authResult.session.userId);
  if (!user) return jsonError("User not found.", 404);

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      username: user.username,
      image: user.image,
    },
  });
}

const patchSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2)
    .max(24)
    .regex(/^[a-zA-Z0-9_]+$/)
    .optional(),
  image: z.string().url().max(512).nullable().optional(),
  name: z.string().trim().min(1).max(48).nullable().optional(),
});

export async function PATCH(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 20);
  if (limited) return limited;

  const bodyResult = await readJsonBody<unknown>(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = patchSchema.safeParse(bodyResult.data);
  if (!parsed.success) return jsonError("Invalid profile update.");

  const user = await updateUser(authResult.session.userId, parsed.data);
  if (!user) return jsonError("User not found.", 404);

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      username: user.username,
      image: user.image,
    },
  });
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { CreatorRole } from "@/lib/users/types";
import { updateUser } from "@/lib/users/registry";
import { jsonError, rateLimit, readJsonBody, requireAuth } from "@/lib/security/api-guard";

const schema = z.object({
  creatorRole: z.enum(["rapper", "producer"] satisfies [CreatorRole, CreatorRole]),
});

export async function POST(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 20);
  if (limited) return limited;

  const bodyResult = await readJsonBody<unknown>(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = schema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError("Invalid creator role.");
  }

  const updated = await updateUser(authResult.session.userId, {
    creatorRole: parsed.data.creatorRole,
  });

  if (!updated) {
    return jsonError("User not found.", 404);
  }

  return NextResponse.json({
    ok: true,
    creatorRole: updated.creatorRole ?? null,
  });
}

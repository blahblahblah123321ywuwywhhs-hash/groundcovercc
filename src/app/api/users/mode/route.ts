import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { canAccessRapDev } from "@/lib/users/admin";
import { getUserById } from "@/lib/users/registry";
import {
  jsonError,
  rateLimit,
  readJsonBody,
  requireAuth,
} from "@/lib/security/api-guard";

const modeSchema = z.object({
  mode: z.enum(["user", "dev"]),
});

export async function POST(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 20);
  if (limited) return limited;

  const bodyResult = await readJsonBody<unknown>(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = modeSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError("Invalid mode.");
  }

  if (parsed.data.mode === "dev") {
    const session = await auth();
    const user = await getUserById(authResult.session.userId);
    if (!canAccessRapDev(session?.user?.email ?? user?.email, user?.rapDevStatus)) {
      return jsonError("Rap Dev access is not approved yet.", 403);
    }
  }

  return NextResponse.json({
    mode: parsed.data.mode,
    ok: true,
  });
}

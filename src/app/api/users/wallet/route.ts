import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureUserForSession, updateUser } from "@/lib/users/registry";
import { solanaAddressSchema } from "@/lib/security/validation";
import { getSessionEmail } from "@/lib/users/session-email";
import { auth } from "@/auth";
import { jsonError, rateLimit, readJsonBody, requireAuth } from "@/lib/security/api-guard";

const walletBodySchema = z.object({
  walletAddress: solanaAddressSchema,
});

export async function POST(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 10);
  if (limited) return limited;

  const bodyResult = await readJsonBody<unknown>(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = walletBodySchema.safeParse(bodyResult.data);
  if (!parsed.success) return jsonError("Invalid wallet address.");

  const session = await auth();
  const email = getSessionEmail(session, session?.user?.email);
  await ensureUserForSession({
    userId: authResult.session.userId,
    email,
    name: session?.user?.name ?? null,
    image: session?.user?.image ?? null,
  });

  const user = await updateUser(authResult.session.userId, {
    walletAddress: parsed.data.walletAddress,
  });
  if (!user) return jsonError("Could not link wallet.", 500);

  return NextResponse.json({ walletAddress: user.walletAddress });
}

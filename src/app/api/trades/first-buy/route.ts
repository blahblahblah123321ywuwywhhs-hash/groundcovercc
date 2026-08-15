import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { recordFirstBuyAndAwardBadges } from "@/lib/launch/first-buy";
import { jsonError, rateLimit, readJsonBody, requireAuth } from "@/lib/security/api-guard";
import { solanaAddressSchema } from "@/lib/security/validation";

const bodySchema = z.object({
  mint: solanaAddressSchema,
  wallet: solanaAddressSchema,
  signature: z.string().min(32).max(128),
  symbol: z.string().min(1).max(12),
  side: z.literal("buy"),
});

export async function POST(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 30);
  if (limited) return limited;

  const bodyResult = await readJsonBody<unknown>(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = bodySchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError("Invalid first-buy payload.");
  }

  const result = await recordFirstBuyAndAwardBadges({
    mint: parsed.data.mint,
    wallet: parsed.data.wallet,
    userId: authResult.session.userId,
    signature: parsed.data.signature,
    symbol: parsed.data.symbol,
  });

  if (!result) {
    return jsonError("Launch not found for this mint.", 404);
  }

  return NextResponse.json(result);
}

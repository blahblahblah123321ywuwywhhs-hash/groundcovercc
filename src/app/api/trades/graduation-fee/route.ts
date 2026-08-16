import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { recordGraduationFeeFromSwap } from "@/lib/launch/record-graduation-fee";
import {
  estimatePlatformFeeLamports,
  getPlatformFeeBps,
} from "@/lib/platform-fee";
import { jsonError, rateLimit, readJsonBody, requireAuth } from "@/lib/security/api-guard";
import { solanaAddressSchema } from "@/lib/security/validation";

const bodySchema = z.object({
  mint: solanaAddressSchema,
  side: z.enum(["buy", "sell"]),
  signature: z.string().min(32).max(128),
  feeAmount: z.string().optional(),
  swapAmount: z.string().optional(),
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
    return jsonError("Invalid graduation fee payload.");
  }

  let feeAmount = parsed.data.feeAmount;
  if (!feeAmount && parsed.data.swapAmount) {
    feeAmount = String(
      estimatePlatformFeeLamports(parsed.data.swapAmount, getPlatformFeeBps()),
    );
  }

  if (!feeAmount) {
    return jsonError("Missing fee amount.");
  }

  const result = await recordGraduationFeeFromSwap({
    mint: parsed.data.mint,
    side: parsed.data.side,
    feeAmount,
    signature: parsed.data.signature,
  });

  return NextResponse.json(result);
}

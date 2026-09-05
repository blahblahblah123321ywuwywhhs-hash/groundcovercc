import { NextRequest, NextResponse } from "next/server";
import { buildSwapTransaction } from "@/lib/jupiter";
import {
  isFanSafeRequest,
  resolveRequestMarketMode,
  validateFanSwapQuote,
} from "@/lib/experience/server-fan-guardrails";
import { FAN_SLIPPAGE_HEADER } from "@/lib/experience/fan-guardrail-headers";
import {
  jsonError,
  rateLimit,
  readJsonBody,
  requireAuth,
} from "@/lib/security/api-guard";
import { swapBodySchema } from "@/lib/security/validation";

export async function POST(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 20);
  if (limited) return limited;

  const bodyResult = await readJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = swapBodySchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError("Invalid swap payload");
  }

  try {
    if (isFanSafeRequest(request)) {
      const slippageHeader = request.headers.get(FAN_SLIPPAGE_HEADER);
      const slippageBps = slippageHeader ? Number(slippageHeader) : 100;
      const check = await validateFanSwapQuote({
        inputMint: parsed.data.quoteResponse.inputMint,
        outputMint: parsed.data.quoteResponse.outputMint,
        inAmount: parsed.data.quoteResponse.inAmount,
        slippageBps: Number.isFinite(slippageBps) ? slippageBps : 100,
        marketMode: resolveRequestMarketMode(request),
        priceImpactPct: parsed.data.quoteResponse.priceImpactPct,
      });
      if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: check.status ?? 400 });
      }
    }

    const swap = await buildSwapTransaction({
      quoteResponse: parsed.data.quoteResponse,
      userPublicKey: parsed.data.userPublicKey,
    });

    if (!swap) {
      return NextResponse.json({ error: "Swap build failed" }, { status: 500 });
    }

    return NextResponse.json(swap);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Swap failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

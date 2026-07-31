import { NextRequest, NextResponse } from "next/server";
import { buildSwapTransaction } from "@/lib/jupiter";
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

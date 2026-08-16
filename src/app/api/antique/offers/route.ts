import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  cancelAntiqueOffer,
  createAntiqueOffer,
  listOpenOffersForMint,
} from "@/lib/launch/antique-offers-store";
import { getLaunchByMint } from "@/lib/launch/registry";
import { isChartFrozen } from "@/lib/launch/lifecycle";
import { jsonError, rateLimit, readJsonBody, requireAuth } from "@/lib/security/api-guard";
import { solanaAddressSchema } from "@/lib/security/validation";

export async function GET(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const mint = request.nextUrl.searchParams.get("mint");
  const parsedMint = solanaAddressSchema.safeParse(mint);
  if (!parsedMint.success) {
    return jsonError("Missing or invalid mint.");
  }

  const launch = await getLaunchByMint(parsedMint.data);
  if (!launch || !isChartFrozen(launch)) {
    return jsonError("Antique market is only available for Genesis antique coins.", 404);
  }

  const offers = await listOpenOffersForMint(parsedMint.data);
  return NextResponse.json({
    offers,
    referencePriceUsd: launch.frozenChartPriceUsd ?? 0,
  });
}

const createSchema = z.object({
  mint: solanaAddressSchema,
  sellerWallet: solanaAddressSchema,
  tokenAmount: z.string().regex(/^\d+$/),
  askPriceSol: z.number().positive().max(1_000_000),
  note: z.string().trim().max(200).optional(),
});

export async function POST(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 20);
  if (limited) return limited;

  const bodyResult = await readJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = createSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError("Invalid antique offer.");
  }

  const launch = await getLaunchByMint(parsed.data.mint);
  if (!launch || !isChartFrozen(launch)) {
    return jsonError("Antique offers require a Genesis antique coin.", 404);
  }

  const offer = await createAntiqueOffer({
    mint: parsed.data.mint,
    sellerWallet: parsed.data.sellerWallet,
    tokenAmount: parsed.data.tokenAmount,
    askPriceSol: parsed.data.askPriceSol,
    referencePriceUsd: launch.frozenChartPriceUsd ?? 0,
    note: parsed.data.note,
  });

  return NextResponse.json({ offer });
}

const cancelSchema = z.object({
  id: z.string().min(4),
  sellerWallet: solanaAddressSchema,
});

export async function DELETE(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const bodyResult = await readJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = cancelSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError("Invalid cancel payload.");
  }

  const ok = await cancelAntiqueOffer(parsed.data.id, parsed.data.sellerWallet);
  if (!ok) return jsonError("Offer not found.", 404);

  return NextResponse.json({ ok: true });
}

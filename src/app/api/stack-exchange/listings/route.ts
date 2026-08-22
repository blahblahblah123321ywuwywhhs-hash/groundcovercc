import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { fetchTokenDetail } from "@/lib/gecko";
import { getRapForMint } from "@/lib/launch/rap";
import {
  canAccessStackExchange,
  daysUntilStackExchangeUnlock,
  getRapBand,
  maxOpenStackListings,
  resolveStackExchangeTier,
  stackExchangeTierLabel,
  stackExchangeUnlockAt,
} from "@/lib/launch/stack-exchange";
import {
  cancelStackListing,
  createStackListing,
  getListingById,
  listOpenListingsForMint,
} from "@/lib/launch/stack-exchange-store";
import { getLaunchByMint } from "@/lib/launch/registry";
import { isChartFrozen } from "@/lib/launch/lifecycle";
import {
  getStackExchangeEscrowAddress,
  isStackExchangeEscrowEnabled,
} from "@/lib/stack-exchange/escrow-config";
import { verifyTokenDepositToEscrow, refundEscrowListing } from "@/lib/stack-exchange/escrow";
import { getRpcConnection } from "@/lib/solana";
import { jsonError, rateLimit, readJsonBody, requireAuth } from "@/lib/security/api-guard";
import { solanaAddressSchema } from "@/lib/security/validation";

function referencePriceUsd(launch: NonNullable<Awaited<ReturnType<typeof getLaunchByMint>>>, livePriceUsd: number) {
  if (isChartFrozen(launch) && launch.frozenChartPriceUsd) {
    return launch.frozenChartPriceUsd;
  }
  return livePriceUsd;
}

export async function GET(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const mint = request.nextUrl.searchParams.get("mint");
  const parsedMint = solanaAddressSchema.safeParse(mint);
  if (!parsedMint.success) {
    return jsonError("Missing or invalid mint.");
  }

  const launch = await getLaunchByMint(parsedMint.data);
  if (!launch) {
    return jsonError("Launch not found.", 404);
  }

  const token = await fetchTokenDetail(launch.poolAddress ?? launch.mint);
  const livePriceUsd = token?.priceUsd ?? launch.frozenChartPriceUsd ?? 0;
  const refUsd = referencePriceUsd(launch, livePriceUsd);
  const tier = resolveStackExchangeTier(launch);
  const rap = await getRapForMint({ mint: launch.mint, referencePriceUsd: refUsd });
  const band = getRapBand(tier);
  const listings = tier === "none" ? [] : await listOpenListingsForMint(launch.mint);

  return NextResponse.json({
    tier,
    tierLabel: stackExchangeTierLabel(tier),
    unlocked: canAccessStackExchange(launch),
    unlockAt: stackExchangeUnlockAt(launch),
    daysUntilUnlock: daysUntilStackExchangeUnlock(launch),
    maxOpenListings: maxOpenStackListings(tier),
    rap,
    rapBand: band,
    referencePriceUsd: refUsd,
    listings,
    escrowEnabled: isStackExchangeEscrowEnabled(),
    escrowWallet: getStackExchangeEscrowAddress(),
  });
}

const createSchema = z.object({
  mint: solanaAddressSchema,
  sellerWallet: solanaAddressSchema,
  tokenAmount: z.string().regex(/^\d+$/),
  askPriceSol: z.number().positive().max(1_000_000),
  note: z.string().trim().max(200).optional(),
  depositSignature: z.string().min(32).max(128).optional(),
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
    return jsonError("Invalid listing.");
  }

  const launch = await getLaunchByMint(parsed.data.mint);
  if (!launch) {
    return jsonError("Launch not found.", 404);
  }

  if (!canAccessStackExchange(launch)) {
    return jsonError("Stack Exchange opens one week after launch.", 403);
  }

  const token = await fetchTokenDetail(launch.poolAddress ?? launch.mint);
  const refUsd = referencePriceUsd(launch, token?.priceUsd ?? launch.frozenChartPriceUsd ?? 0);

  if (isStackExchangeEscrowEnabled()) {
    if (!parsed.data.depositSignature) {
      return jsonError("Deposit tokens to escrow before listing.", 400);
    }
    const connection = getRpcConnection();
    const depositOk = await verifyTokenDepositToEscrow({
      connection,
      signature: parsed.data.depositSignature,
      mint: parsed.data.mint,
      sellerWallet: parsed.data.sellerWallet,
      tokenAmount: parsed.data.tokenAmount,
    });
    if (!depositOk) {
      return jsonError("Could not verify token deposit to escrow.", 400);
    }
  }

  const result = await createStackListing({
    launch,
    sellerWallet: parsed.data.sellerWallet,
    tokenAmount: parsed.data.tokenAmount,
    askPriceSol: parsed.data.askPriceSol,
    referencePriceUsd: refUsd,
    note: parsed.data.note,
    depositSignature: parsed.data.depositSignature,
  });

  if ("error" in result) {
    return jsonError(result.error, 400);
  }

  return NextResponse.json({ listing: result.listing });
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

  const listing = await getListingById(parsed.data.id);
  if (!listing || listing.sellerWallet !== parsed.data.sellerWallet || listing.status !== "open") {
    return jsonError("Listing not found.", 404);
  }

  if (listing.escrow && listing.depositSignature) {
    const connection = getRpcConnection();
    const refund = await refundEscrowListing({ connection, listing });
    if ("error" in refund) {
      return jsonError(refund.error, 400);
    }
  }

  const ok = await cancelStackListing(parsed.data.id, parsed.data.sellerWallet);
  if (!ok) return jsonError("Listing not found.", 404);

  return NextResponse.json({ ok: true });
}

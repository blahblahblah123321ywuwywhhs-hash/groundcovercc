import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { fulfillStackListing, getListingById } from "@/lib/launch/stack-exchange-store";
import { canAccessStackExchange } from "@/lib/launch/stack-exchange";
import { getLaunchByMint } from "@/lib/launch/registry";
import { getRpcConnection } from "@/lib/solana";
import {
  getStackExchangeEscrowAddress,
  isStackExchangeEscrowEnabled,
} from "@/lib/stack-exchange/escrow-config";
import { settleEscrowPurchase } from "@/lib/stack-exchange/escrow";
import { verifySolPayment } from "@/lib/stack-exchange/payments";
import { jsonError, rateLimit, readJsonBody, requireAuth } from "@/lib/security/api-guard";
import { solanaAddressSchema } from "@/lib/security/validation";

const purchaseSchema = z.object({
  listingId: z.string().min(4),
  buyerWallet: solanaAddressSchema,
  paymentSignature: z.string().min(32).max(128),
});

export async function POST(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 30);
  if (limited) return limited;

  const bodyResult = await readJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = purchaseSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError("Invalid purchase payload.");
  }

  const listing = await getListingById(parsed.data.listingId);
  if (!listing || listing.status !== "open") {
    return jsonError("Listing not found or already filled.", 404);
  }

  const launch = await getLaunchByMint(listing.mint);
  if (!launch || !canAccessStackExchange(launch)) {
    return jsonError("Stack Exchange is not available for this coin.", 403);
  }

  const connection = getRpcConnection();
  const escrowEnabled = isStackExchangeEscrowEnabled();
  const escrowWallet = getStackExchangeEscrowAddress();

  if (escrowEnabled && listing.escrow && escrowWallet) {
    const settlement = await settleEscrowPurchase({
      connection,
      listing,
      buyerWallet: parsed.data.buyerWallet,
      paymentSignature: parsed.data.paymentSignature,
    });

    if ("error" in settlement) {
      return jsonError(settlement.error, 400);
    }

    const result = await fulfillStackListing({
      id: listing.id,
      buyerWallet: parsed.data.buyerWallet,
      paymentSignature: parsed.data.paymentSignature,
      settlementSignature: settlement.settlementSignature,
    });

    if ("error" in result) {
      return jsonError(result.error, 400);
    }

    return NextResponse.json({
      listing: result.listing,
      message: "Purchase complete — SOL sent to seller and tokens delivered to your wallet.",
      settlementSignature: settlement.settlementSignature,
    });
  }

  const paymentOk = await verifySolPayment({
    connection,
    signature: parsed.data.paymentSignature,
    expectedFrom: parsed.data.buyerWallet,
    expectedTo: listing.sellerWallet,
    expectedSol: listing.askPriceSol,
  });

  if (!paymentOk) {
    return jsonError("Could not verify SOL payment to the seller.", 400);
  }

  const result = await fulfillStackListing({
    id: listing.id,
    buyerWallet: parsed.data.buyerWallet,
    paymentSignature: parsed.data.paymentSignature,
  });

  if ("error" in result) {
    return jsonError(result.error, 400);
  }

  return NextResponse.json({
    listing: result.listing,
    message:
      "Payment verified. The seller should send tokens to your wallet — save this tx as proof.",
  });
}

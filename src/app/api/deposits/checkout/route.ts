import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  computeDepositTotalCents,
  depositsEnabled,
  getDepositDailyMaxUsdCents,
  isAllowedDepositAmount,
} from "@/lib/deposits/amounts";
import { quoteSolLamportsForUsd } from "@/lib/deposits/pricing";
import { createDeposit, sumDepositTotalsSince, updateDeposit } from "@/lib/deposits/store";
import { createDepositCheckoutSession } from "@/lib/deposits/stripe-checkout";
import { toDepositPublicView } from "@/lib/deposits/serialize";
import { solanaAddressSchema } from "@/lib/security/validation";
import { ensureUserForSession, getUserById, updateUser } from "@/lib/users/registry";
import { getSessionEmail } from "@/lib/users/session-email";
import { auth } from "@/auth";
import { jsonError, rateLimit, readJsonBody, requireAuth } from "@/lib/security/api-guard";

const checkoutSchema = z.object({
  walletAddress: solanaAddressSchema,
  amountUsdCents: z.number().int().positive(),
});

export async function POST(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  if (!depositsEnabled()) {
    return jsonError("Card deposits are not enabled yet. Add STRIPE_SECRET_KEY.", 503);
  }

  const limited = rateLimit(request, authResult.session.userId, 10);
  if (limited) return limited;

  const bodyResult = await readJsonBody<unknown>(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = checkoutSchema.safeParse(bodyResult.data);
  if (!parsed.success) return jsonError("Invalid deposit request.");

  const { walletAddress, amountUsdCents } = parsed.data;
  if (!isAllowedDepositAmount(amountUsdCents)) {
    return jsonError("Choose one of the preset deposit amounts.");
  }

  const session = await auth();
  const email = getSessionEmail(session, session?.user?.email);
  await ensureUserForSession({
    userId: authResult.session.userId,
    email,
    name: session?.user?.name ?? null,
    image: session?.user?.image ?? null,
  });

  const user = await getUserById(authResult.session.userId);
  if (!user) return jsonError("User not found.", 404);

  if (user.walletAddress && user.walletAddress !== walletAddress) {
    return jsonError("Wallet address does not match your linked Phantom wallet.");
  }

  if (!user.walletAddress) {
    await updateUser(authResult.session.userId, { walletAddress });
  }

  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);
  const spentToday = await sumDepositTotalsSince(
    authResult.session.userId,
    dayStart.getTime(),
  );
  const { feeUsdCents, totalUsdCents } = computeDepositTotalCents(amountUsdCents);
  if (spentToday + totalUsdCents > getDepositDailyMaxUsdCents()) {
    return jsonError("Daily deposit limit reached. Try again tomorrow.");
  }

  let quote: { solUsdRate: number; amountSolLamports: number };
  try {
    quote = await quoteSolLamportsForUsd(amountUsdCents);
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Could not quote SOL price.",
      503,
    );
  }

  const deposit = await createDeposit({
    userId: authResult.session.userId,
    walletAddress,
    amountUsdCents,
    feeUsdCents,
    totalUsdCents,
    amountSolLamports: quote.amountSolLamports,
    solUsdRate: quote.solUsdRate,
    stripeSessionId: null,
    stripePaymentIntentId: null,
    status: "pending",
    txSignature: null,
    failureReason: null,
  });

  try {
    const checkoutSession = await createDepositCheckoutSession(deposit);
    const updated = await updateDeposit(deposit.id, {
      stripeSessionId: checkoutSession.id,
    });

    return NextResponse.json({
      checkoutUrl: checkoutSession.url,
      deposit: toDepositPublicView(updated ?? deposit),
    });
  } catch (error) {
    await updateDeposit(deposit.id, {
      status: "failed",
      failureReason:
        error instanceof Error ? error.message : "Could not create Stripe checkout.",
    });
    return jsonError(
      error instanceof Error ? error.message : "Could not create Stripe checkout.",
      500,
    );
  }
}

export async function GET(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const { listDepositsForUser } = await import("@/lib/deposits/store");
  const deposits = await listDepositsForUser(authResult.session.userId, 20);
  return NextResponse.json({
    deposits: deposits.map(toDepositPublicView),
  });
}

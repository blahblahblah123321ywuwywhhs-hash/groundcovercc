import "server-only";

import type Stripe from "stripe";
import { getStripeClient } from "@/lib/payouts/stripe";
import { getPublicAppUrl } from "@/lib/env/public";
import type { Deposit } from "@/lib/deposits/types";

function getAppUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.AUTH_URL?.trim() ||
    getPublicAppUrl()
  );
}

export async function createDepositCheckoutSession(deposit: Deposit): Promise<Stripe.Checkout.Session> {
  const stripe = getStripeClient();
  if (!stripe) {
    throw new Error("Stripe is not configured. Add STRIPE_SECRET_KEY.");
  }

  const amountSol = (deposit.amountSolLamports / 1_000_000_000).toFixed(4);
  const appUrl = getAppUrl();

  return stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: deposit.totalUsdCents,
          product_data: {
            name: `Add ${amountSol} SOL to Phantom`,
            description: `Instant SOL to ${deposit.walletAddress.slice(0, 4)}…${deposit.walletAddress.slice(-4)}`,
          },
        },
      },
    ],
    metadata: {
      depositId: deposit.id,
      userId: deposit.userId,
      walletAddress: deposit.walletAddress,
    },
    success_url: `${appUrl}/vault?deposit=success&id=${deposit.id}`,
    cancel_url: `${appUrl}/vault?deposit=cancel&id=${deposit.id}`,
  });
}

export function constructStripeDepositEvent(
  rawBody: string,
  signature: string | null,
): Stripe.Event {
  const stripe = getStripeClient();
  const secret = process.env.STRIPE_DEPOSIT_WEBHOOK_SECRET?.trim();
  if (!stripe || !secret) {
    throw new Error("Stripe deposit webhook is not configured.");
  }
  if (!signature) {
    throw new Error("Missing Stripe signature.");
  }
  return stripe.webhooks.constructEvent(rawBody, signature, secret);
}

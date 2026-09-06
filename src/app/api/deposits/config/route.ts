import { NextResponse } from "next/server";
import {
  DEPOSIT_PRESET_USD_CENTS,
  computeDepositTotalCents,
  depositsEnabled,
  getDepositDailyMaxUsdCents,
  getDepositFeeBps,
  getDepositMaxUsdCents,
} from "@/lib/deposits/amounts";
import { isTreasuryConfigured } from "@/lib/treasury/wallet";
import { isStripeConfigured } from "@/lib/payouts/stripe";

export async function GET() {
  return NextResponse.json({
    enabled: depositsEnabled(),
    stripeConfigured: isStripeConfigured(),
    treasuryConfigured: isTreasuryConfigured(),
    presetsUsdCents: DEPOSIT_PRESET_USD_CENTS,
    feeBps: getDepositFeeBps(),
    maxUsdCents: getDepositMaxUsdCents(),
    dailyMaxUsdCents: getDepositDailyMaxUsdCents(),
    notes: [
      "Deposits buy SOL and send it to your connected Phantom wallet.",
      "Debit and credit cards work best. Prepaid and gift cards are often declined.",
    ],
  });
}

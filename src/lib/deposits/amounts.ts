import "server-only";

export const DEPOSIT_PRESET_USD_CENTS = [2500, 5000, 10000] as const;

export type DepositPresetUsdCents = (typeof DEPOSIT_PRESET_USD_CENTS)[number];

export function getDepositFeeBps(): number {
  const raw = process.env.DEPOSIT_FEE_BPS?.trim() ?? "400";
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.min(Math.round(parsed), 2000);
}

export function getDepositMaxUsdCents(): number {
  const raw = process.env.DEPOSIT_MAX_USD_CENTS?.trim() ?? "10000";
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 10000;
}

export function getDepositDailyMaxUsdCents(): number {
  const raw = process.env.DEPOSIT_DAILY_MAX_USD_CENTS?.trim() ?? "20000";
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 20000;
}

export function computeDepositFeeCents(amountUsdCents: number): number {
  const feeBps = getDepositFeeBps();
  if (feeBps <= 0) return 0;
  return Math.ceil((amountUsdCents * feeBps) / 10_000);
}

export function computeDepositTotalCents(amountUsdCents: number): {
  feeUsdCents: number;
  totalUsdCents: number;
} {
  const feeUsdCents = computeDepositFeeCents(amountUsdCents);
  return {
    feeUsdCents,
    totalUsdCents: amountUsdCents + feeUsdCents,
  };
}

export function isAllowedDepositAmount(amountUsdCents: number): boolean {
  if (!Number.isInteger(amountUsdCents) || amountUsdCents <= 0) return false;
  if (amountUsdCents > getDepositMaxUsdCents()) return false;
  return (DEPOSIT_PRESET_USD_CENTS as readonly number[]).includes(amountUsdCents);
}

export function depositsEnabled(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

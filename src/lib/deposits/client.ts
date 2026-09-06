"use client";

import type { DepositPublicView } from "@/lib/deposits/types";

export interface DepositConfig {
  enabled: boolean;
  stripeConfigured: boolean;
  treasuryConfigured: boolean;
  presetsUsdCents: number[];
  feeBps: number;
  maxUsdCents: number;
  dailyMaxUsdCents: number;
  notes: string[];
}

export async function fetchDepositConfig(): Promise<DepositConfig | null> {
  const response = await fetch("/api/deposits/config");
  if (!response.ok) return null;
  return (await response.json()) as DepositConfig;
}

export async function createDepositCheckout(input: {
  walletAddress: string;
  amountUsdCents: number;
}): Promise<{ checkoutUrl: string; deposit: DepositPublicView }> {
  const response = await fetch("/api/deposits/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const json = (await response.json()) as {
    checkoutUrl?: string;
    deposit?: DepositPublicView;
    error?: string;
  };
  if (!response.ok) {
    if (response.status === 401) {
      window.location.href = `/login?callbackUrl=${encodeURIComponent("/vault")}`;
      throw new Error("Sign in to add funds.");
    }
    throw new Error(json.error ?? "Could not start checkout.");
  }
  if (!json.checkoutUrl || !json.deposit) {
    throw new Error("Invalid checkout response.");
  }
  return { checkoutUrl: json.checkoutUrl, deposit: json.deposit };
}

export async function fetchDepositStatus(depositId: string): Promise<DepositPublicView | null> {
  const response = await fetch(`/api/deposits/${encodeURIComponent(depositId)}`);
  if (!response.ok) return null;
  const json = (await response.json()) as { deposit?: DepositPublicView };
  return json.deposit ?? null;
}

export async function fetchDepositHistory(): Promise<DepositPublicView[]> {
  const response = await fetch("/api/deposits/checkout");
  if (!response.ok) return [];
  const json = (await response.json()) as { deposits?: DepositPublicView[] };
  return json.deposits ?? [];
}

export function formatUsdCents(cents: number): string {
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

export function depositStatusLabel(status: DepositPublicView["status"]): string {
  switch (status) {
    case "pending":
      return "Waiting for payment";
    case "paid":
      return "Payment received";
    case "fulfilling":
      return "Sending SOL";
    case "completed":
      return "Complete";
    case "failed":
      return "Failed";
    case "refunded":
      return "Refunded";
    default:
      return status;
  }
}

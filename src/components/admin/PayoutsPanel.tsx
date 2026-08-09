"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  Banknote,
  Copy,
  ExternalLink,
  Loader2,
  RefreshCw,
  Wallet,
} from "lucide-react";

interface PlatformEarnings {
  feeEnabled: boolean;
  feeBps: number;
  feeLabel: string;
  walletAddress: string | null;
  walletConfigured: boolean;
  solBalance: number | null;
  solUsdPrice: number | null;
  estimatedUsd: number | null;
  solscanUrl: string | null;
}

interface StripePayoutStatus {
  configured: boolean;
  accountId: string | null;
  onboardingComplete: boolean;
  payoutsEnabled: boolean;
  chargesEnabled: boolean;
  bankLast4: string | null;
  bankName: string | null;
  dashboardUrl: string | null;
}

interface PayoutsResponse {
  earnings?: PlatformEarnings;
  stripe?: StripePayoutStatus;
  error?: string;
}

function formatUsd(value: number | null): string {
  if (value == null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatSol(value: number | null): string {
  if (value == null) return "—";
  return `${value.toFixed(4)} SOL`;
}

export function PayoutsPanel() {
  const searchParams = useSearchParams();
  const [earnings, setEarnings] = useState<PlatformEarnings | null>(null);
  const [stripe, setStripe] = useState<StripePayoutStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadPayouts = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/admin/payouts");
      const json = (await response.json()) as PayoutsResponse;
      if (!response.ok) {
        throw new Error(json.error ?? "Could not load payout settings.");
      }
      setEarnings(json.earnings ?? null);
      setStripe(json.stripe ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load payout settings.");
      setEarnings(null);
      setStripe(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayouts();
  }, [loadPayouts]);

  useEffect(() => {
    const stripeParam = searchParams.get("stripe");
    if (stripeParam === "return") {
      setNotice("Stripe onboarding finished. Refreshing your bank connection status.");
      loadPayouts();
    } else if (stripeParam === "refresh") {
      setNotice("Stripe session expired. You can connect your bank again below.");
    }
  }, [searchParams, loadPayouts]);

  const copyWallet = async () => {
    if (!earnings?.walletAddress) return;
    await navigator.clipboard.writeText(earnings.walletAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const startStripeConnect = async (action: "connect" | "dashboard") => {
    setBusy(action);
    setError(null);

    try {
      const response = await fetch("/api/admin/payouts/stripe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !json.url) {
        throw new Error(json.error ?? "Could not open Stripe.");
      }
      window.location.href = json.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open Stripe.");
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-zinc-100">Payouts & earnings</h1>
          <p className="text-sm text-zinc-500">
            Swap fees land in your Solana wallet. Connect a bank account for fiat payouts.
          </p>
        </div>
        <button
          type="button"
          onClick={loadPayouts}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2 text-sm text-zinc-300 transition hover:border-violet-500/40 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {notice && (
        <div className="rounded-lg border border-violet-500/20 bg-violet-500/10 px-4 py-3 text-sm text-violet-200">
          {notice}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16 text-zinc-500">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-5">
            <div className="mb-4 flex items-center gap-2 text-violet-300">
              <Wallet className="h-4 w-4" />
              <h2 className="text-sm font-semibold uppercase tracking-wide">Swap fee earnings</h2>
            </div>

            {!earnings?.walletConfigured ? (
              <div className="space-y-3 text-sm text-zinc-400">
                <p>
                  Set <code className="text-zinc-300">PLATFORM_FEE_WALLET</code> in Vercel to your
                  Solana wallet. Jupiter sends {earnings?.feeLabel ?? "0.30%"} of each swap there
                  automatically.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-purple-900/20 bg-zinc-900/40 p-4">
                    <p className="text-xs text-zinc-500">Wallet balance</p>
                    <p className="mt-1 text-lg font-semibold text-zinc-100">
                      {formatSol(earnings.solBalance)}
                    </p>
                    <p className="text-xs text-zinc-500">{formatUsd(earnings.estimatedUsd)} est.</p>
                  </div>
                  <div className="rounded-lg border border-purple-900/20 bg-zinc-900/40 p-4">
                    <p className="text-xs text-zinc-500">Platform fee</p>
                    <p className="mt-1 text-lg font-semibold text-zinc-100">{earnings.feeLabel}</p>
                    <p className="text-xs text-zinc-500">
                      {earnings.feeEnabled ? "Active on swaps" : "Not active"}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-500">
                    Fee wallet
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="break-all rounded-lg border border-purple-900/20 bg-zinc-900/60 px-3 py-2 text-xs text-zinc-300">
                      {earnings.walletAddress}
                    </code>
                    <button
                      type="button"
                      onClick={copyWallet}
                      className="inline-flex items-center gap-1 rounded-lg border border-purple-900/30 px-2.5 py-2 text-xs text-zinc-300 hover:border-violet-500/40"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {copied ? "Copied" : "Copy"}
                    </button>
                    {earnings.solscanUrl && (
                      <a
                        href={earnings.solscanUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-purple-900/30 px-2.5 py-2 text-xs text-violet-300 hover:border-violet-500/40"
                      >
                        Solscan
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-100/90">
                  <p className="font-medium text-amber-200">How this reaches your bank</p>
                  <p className="mt-1 text-amber-100/80">
                    Jupiter pays fees in SOL to this wallet on-chain. To move profit to your bank,
                    swap SOL to USD on Coinbase, Kraken, or another exchange, then withdraw to the
                    bank account you connect below.
                  </p>
                </div>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-5">
            <div className="mb-4 flex items-center gap-2 text-violet-300">
              <Banknote className="h-4 w-4" />
              <h2 className="text-sm font-semibold uppercase tracking-wide">Bank account</h2>
            </div>

            {!stripe?.configured ? (
              <div className="space-y-3 text-sm text-zinc-400">
                <p>
                  Add <code className="text-zinc-300">STRIPE_SECRET_KEY</code> to Vercel, redeploy,
                  then return here to connect your bank through Stripe.
                </p>
                <p>
                  Stripe handles identity verification and stores your bank details securely — we
                  never save routing or account numbers in GroundCover.
                </p>
              </div>
            ) : stripe.onboardingComplete && stripe.payoutsEnabled ? (
              <div className="space-y-4">
                <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3">
                  <p className="text-sm font-medium text-emerald-200">Bank connected</p>
                  <p className="mt-1 text-sm text-emerald-100/80">
                    {stripe.bankName ? `${stripe.bankName} ` : ""}
                    {stripe.bankLast4 ? `•••• ${stripe.bankLast4}` : "Payout account on file"}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy === "dashboard"}
                  onClick={() => startStripeConnect("dashboard")}
                  className="inline-flex items-center gap-2 rounded-lg border border-violet-500/30 bg-violet-500/10 px-4 py-2.5 text-sm text-violet-200 transition hover:bg-violet-500/20 disabled:opacity-60"
                >
                  {busy === "dashboard" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ArrowUpRight className="h-4 w-4" />
                  )}
                  Open Stripe dashboard
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-zinc-400">
                  Connect your bank account with Stripe Express. You&apos;ll verify identity and add
                  the account where you want USD payouts sent after you convert SOL earnings.
                </p>
                <button
                  type="button"
                  disabled={busy === "connect"}
                  onClick={() => startStripeConnect("connect")}
                  className="inline-flex items-center gap-2 rounded-lg border border-violet-500/30 bg-violet-500/10 px-4 py-2.5 text-sm font-medium text-violet-200 transition hover:bg-violet-500/20 disabled:opacity-60"
                >
                  {busy === "connect" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Banknote className="h-4 w-4" />
                  )}
                  Connect bank account
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Loader2,
  RefreshCw,
  TrendingUp,
  Wallet,
} from "lucide-react";
import type { GraduationFeeAccrual } from "@/lib/launch/graduation-fee-ledger";
import { shortenAddress } from "@/lib/format";
import { cn } from "@/lib/utils";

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

interface LedgerSummary {
  totalAccruals: number;
  platformShareLamports: number;
  artistShareLamports: number;
  unpaidArtistShareLamports: number;
  paidArtistShareLamports: number;
  last30DaysPlatformShareLamports: number;
  recentAccruals: GraduationFeeAccrual[];
}

interface MetricsResponse {
  earnings?: PlatformEarnings;
  ledger?: LedgerSummary;
  estimatedNetSol?: number | null;
  estimatedNetUsd?: number | null;
  error?: string;
}

function formatUsd(value: number | null | undefined): string {
  if (value == null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

function lamportsToSol(lamports: number): string {
  return (lamports / 1e9).toFixed(6);
}

function formatSol(value: number | null | undefined): string {
  if (value == null) return "—";
  return `${value.toFixed(4)} SOL`;
}

function formatDate(ms: number): string {
  return new Date(ms).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function AdminMetricsPanel() {
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/metrics");
      const json = (await response.json()) as MetricsResponse;
      if (!response.ok) throw new Error(json.error ?? "Could not load metrics.");
      setMetrics(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load metrics.");
      setMetrics(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-16 text-zinc-500">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading platform metrics…
      </div>
    );
  }

  if (error || !metrics?.earnings || !metrics.ledger) {
    return (
      <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
        {error ?? "Could not load metrics."}
      </div>
    );
  }

  const { earnings, ledger, estimatedNetSol, estimatedNetUsd } = metrics;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-zinc-100">Platform metrics</h1>
          <p className="mt-1 max-w-2xl text-sm text-zinc-500">
            Swap fees from Jupiter land in your fee wallet. Graduation birthday splits are tracked
            in the ledger — artist shares still owed reduce estimated net profit below.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-2 rounded-lg border border-purple-900/30 px-3 py-2 text-sm text-zinc-400 transition hover:border-violet-500/30 hover:text-violet-200"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {!earnings.walletConfigured && (
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
          Set <code className="text-amber-50">PLATFORM_FEE_WALLET</code> and{" "}
          <code className="text-amber-50">PLATFORM_FEE_BPS</code> on Vercel to collect swap fees.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          icon={Wallet}
          label="Fee wallet balance"
          primary={formatSol(earnings.solBalance)}
          secondary={formatUsd(earnings.estimatedUsd)}
          accent="violet"
        />
        <MetricCard
          icon={TrendingUp}
          label="Est. net profit"
          primary={formatSol(estimatedNetSol ?? null)}
          secondary={formatUsd(estimatedNetUsd ?? null)}
          hint="Wallet SOL minus unpaid artist birthday fees (ledger)"
          accent="emerald"
        />
        <MetricCard
          icon={TrendingUp}
          label="Platform share (30d)"
          primary={`${lamportsToSol(ledger.last30DaysPlatformShareLamports)} SOL`}
          secondary={`${ledger.totalAccruals} tracked swap${ledger.totalAccruals === 1 ? "" : "s"}`}
          hint="Ledger accruals from graduated coins"
          accent="sky"
        />
        <MetricCard
          icon={Wallet}
          label="Swap fee rate"
          primary={earnings.feeEnabled ? earnings.feeLabel : "Off"}
          secondary={earnings.feeEnabled ? "Per in-app Jupiter swap" : "Not configured"}
          accent="zinc"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-5">
          <h2 className="text-sm font-semibold text-zinc-200">Revenue breakdown</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <Row label="Fee wallet (live)" value={formatSol(earnings.solBalance)} />
            <Row label="Wallet USD estimate" value={formatUsd(earnings.estimatedUsd)} />
            <Row
              label="Platform share (all time, ledger)"
              value={`${lamportsToSol(ledger.platformShareLamports)} SOL eq.`}
            />
            <Row
              label="Artist share owed (unpaid)"
              value={`${lamportsToSol(ledger.unpaidArtistShareLamports)} SOL eq.`}
            />
            <Row
              label="Artist share paid out"
              value={`${lamportsToSol(ledger.paidArtistShareLamports)} SOL eq.`}
            />
          </dl>
          <p className="mt-4 text-xs text-zinc-600">
            Ledger amounts mix SOL and token fee units on buys — use the live wallet balance as
            ground truth for cash on hand.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/admin/payouts"
              className="text-sm text-violet-400 hover:underline"
            >
              Payouts & bank →
            </Link>
            <Link
              href="/admin/graduation-fees"
              className="text-sm text-violet-400 hover:underline"
            >
              Pay artists →
            </Link>
          </div>
        </section>

        <section className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-zinc-200">Fee wallet</h2>
            {earnings.solscanUrl && (
              <a
                href={earnings.solscanUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-violet-400 hover:underline"
              >
                Solscan
                <ArrowUpRight className="h-3 w-3" />
              </a>
            )}
          </div>
          <p className="mt-3 break-all font-mono text-xs text-zinc-400">
            {earnings.walletAddress ?? "Not configured"}
          </p>
          <p className="mt-4 text-sm text-zinc-500">
            SOL price:{" "}
            <span className="text-zinc-300">
              {earnings.solUsdPrice != null ? formatUsd(earnings.solUsdPrice) : "—"}
            </span>
          </p>
        </section>
      </div>

      {ledger.recentAccruals.length > 0 && (
        <section className="overflow-x-auto rounded-xl border border-purple-900/25">
          <div className="border-b border-purple-900/25 px-4 py-3">
            <h2 className="text-sm font-semibold text-zinc-200">Recent fee accruals</h2>
          </div>
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-purple-900/25 bg-zinc-900/40 text-xs uppercase text-zinc-500">
              <tr>
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3">Mint</th>
                <th className="px-4 py-3">Side</th>
                <th className="px-4 py-3">Platform</th>
                <th className="px-4 py-3">Artist</th>
              </tr>
            </thead>
            <tbody>
              {ledger.recentAccruals.map((row) => (
                <tr key={row.id} className="border-b border-purple-900/15">
                  <td className="px-4 py-3 text-zinc-400">{formatDate(row.accruedAt)}</td>
                  <td className="px-4 py-3 font-mono text-xs text-zinc-300">
                    {shortenAddress(row.mint)}
                  </td>
                  <td className="px-4 py-3 capitalize text-zinc-400">{row.side}</td>
                  <td className="px-4 py-3 text-emerald-300">
                    {lamportsToSol(Number(row.platformFeeAmount))}
                  </td>
                  <td className="px-4 py-3 text-amber-200/80">
                    {lamportsToSol(Number(row.artistFeeAmount))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  primary,
  secondary,
  hint,
  accent,
}: {
  icon: typeof Wallet;
  label: string;
  primary: string;
  secondary: string;
  hint?: string;
  accent: "violet" | "emerald" | "sky" | "zinc";
}) {
  const accentClass = {
    violet: "border-violet-500/25 bg-violet-500/5 text-violet-300",
    emerald: "border-emerald-500/25 bg-emerald-500/5 text-emerald-300",
    sky: "border-sky-500/25 bg-sky-500/5 text-sky-300",
    zinc: "border-purple-900/25 bg-zinc-900/40 text-zinc-300",
  }[accent];

  return (
    <div className={cn("rounded-xl border p-5", accentClass)}>
      <div className="mb-3 flex items-center gap-2 text-xs uppercase tracking-wide opacity-80">
        <Icon className="h-4 w-4" />
        {label}
      </div>
      <p className="text-2xl font-semibold text-zinc-100">{primary}</p>
      <p className="mt-1 text-sm text-zinc-400">{secondary}</p>
      {hint && <p className="mt-2 text-xs text-zinc-600">{hint}</p>}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-zinc-500">{label}</dt>
      <dd className="font-mono text-zinc-200">{value}</dd>
    </div>
  );
}

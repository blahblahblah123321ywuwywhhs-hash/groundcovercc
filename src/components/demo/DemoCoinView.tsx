"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { TradingChart } from "@/components/charts/TradingChart";
import type { ChartTimeframe } from "@/lib/demo/types";
import type { TopHolderEntry } from "@/lib/demo/types";
import type { OhlcvCandle, TokenDetail } from "@/lib/types";
import { formatCompactNumber, formatPercent, formatUsd } from "@/lib/format";
import { percentColor } from "@/lib/utils";

export function DemoCoinView() {
  const [timeframe, setTimeframe] = useState<ChartTimeframe>("5m");
  const [token, setToken] = useState<TokenDetail | null>(null);
  const [candles, setCandles] = useState<OhlcvCandle[]>([]);
  const [holders, setHolders] = useState<TopHolderEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDemo = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/demo?timeframe=${timeframe}`);
      const json = (await response.json()) as {
        token?: TokenDetail;
        candles?: OhlcvCandle[];
        holders?: TopHolderEntry[];
        error?: string;
      };
      if (!response.ok) throw new Error(json.error ?? "Failed to load demo coin");
      setToken(json.token ?? null);
      setCandles(json.candles ?? []);
      setHolders(json.holders ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load demo coin");
    } finally {
      setLoading(false);
    }
  }, [timeframe]);

  useEffect(() => {
    loadDemo();
  }, [loadDemo]);

  if (loading && !token) {
    return (
      <div className="flex justify-center py-16 text-zinc-500">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-zinc-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to trade
      </Link>

      <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-violet-300">Demo Asset</p>
            <h1 className="text-2xl font-semibold text-zinc-100">
              {token?.name ?? "GroundCover Demo"}{" "}
              <span className="text-zinc-500">({token?.symbol ?? "DEMO"})</span>
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              TradingView-style chart with customizable candles and holder board.
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-semibold text-zinc-100">
              {formatUsd(token?.priceUsd ?? 0)}
            </p>
            <p className={`text-sm ${percentColor(token?.priceChange24h ?? 0)}`}>
              {formatPercent(token?.priceChange24h ?? 0)} 24h
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      <TradingChart
        data={candles}
        timeframe={timeframe}
        onTimeframeChange={setTimeframe}
        loading={loading}
      />

      <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4">
        <h3 className="mb-3 text-sm font-semibold text-zinc-100">Top Holders</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="border-b border-purple-900/25 text-left text-xs text-zinc-500">
              <tr>
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">Holder</th>
                <th className="px-3 py-2">Balance</th>
                <th className="px-3 py-2">Value</th>
              </tr>
            </thead>
            <tbody>
              {holders.map((holder) => (
                <tr key={holder.address} className="border-b border-purple-900/15 last:border-b-0">
                  <td className="px-3 py-2 text-zinc-500">{holder.rank}</td>
                  <td className="px-3 py-2 text-zinc-200">{holder.displayName}</td>
                  <td className="px-3 py-2 text-zinc-300">
                    {formatCompactNumber(holder.balanceTokens)} ({holder.percentOfSupply.toFixed(1)}%)
                  </td>
                  <td className="px-3 py-2 text-emerald-300">{formatUsd(holder.valueUsd, true)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

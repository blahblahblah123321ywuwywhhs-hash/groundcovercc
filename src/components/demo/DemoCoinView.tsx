"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { TradingChart } from "@/components/charts/TradingChart";
import { DemoToolsPanel } from "@/components/demo/DemoToolsPanel";
import { DemoTradePanel } from "@/components/demo/DemoTradePanel";
import { TokenAboutPanel } from "@/components/token/TokenAboutPanel";
import { buildDemoAboutStats } from "@/lib/token/about-stats";
import type { DemoHolder } from "@/lib/demo/holders";
import type { ChartTimeframe } from "@/lib/demo/types";
import type { DemoTrade } from "@/lib/demo/trades";
import type { OhlcvCandle, TokenDetail } from "@/lib/types";
import { formatAge, formatCompactNumber, formatPercent, formatUsd } from "@/lib/format";
import { percentColor } from "@/lib/utils";

export function DemoCoinView() {
  const [timeframe, setTimeframe] = useState<ChartTimeframe>("5m");
  const [token, setToken] = useState<TokenDetail | null>(null);
  const [candles, setCandles] = useState<OhlcvCandle[]>([]);
  const [holders, setHolders] = useState<DemoHolder[]>([]);
  const [trades, setTrades] = useState<DemoTrade[]>([]);
  const [stats, setStats] = useState({
    holderCount: 0,
    top10Pct: 0,
    sniperPct: 0,
    devPct: 0,
    lpPct: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tradeTick, setTradeTick] = useState(0);

  const loadDemo = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/demo?timeframe=${timeframe}`);
      const json = (await response.json()) as {
        token?: TokenDetail;
        candles?: OhlcvCandle[];
        holders?: DemoHolder[];
        trades?: DemoTrade[];
        stats?: typeof stats;
        error?: string;
      };
      if (!response.ok) throw new Error(json.error ?? "Failed to load demo coin");
      setToken(json.token ?? null);
      setCandles(json.candles ?? []);
      setHolders(json.holders ?? []);
      setTrades(json.trades ?? []);
      if (json.stats) setStats(json.stats);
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

  const priceUsd = token?.priceUsd ?? 0;

  return (
    <div className="space-y-4">
      <Link
        href="/market"
        className="inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-zinc-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to trade
      </Link>

      <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4 lg:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-violet-500/15 text-lg font-bold text-violet-300">
              DM
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-violet-300">Practice Coin</p>
              <h1 className="text-2xl font-semibold text-zinc-100">
                {token?.name ?? "GroundCover Demo"}{" "}
                <span className="text-zinc-500">({token?.symbol ?? "DEMO"})</span>
              </h1>
              <p className="mt-1 text-sm text-zinc-500">
                Axiom-style layout — chart, tools, buy/sell on the right.
              </p>
            </div>
          </div>

          <div className="text-left lg:text-right">
            <p className="text-2xl font-semibold text-zinc-100">{formatUsd(priceUsd)}</p>
            <p className={`text-sm ${percentColor(token?.priceChange24h ?? 0)}`}>
              {formatPercent(token?.priceChange24h ?? 0)} 24h
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          <MiniStat label="MC" value={formatUsd(token?.marketCapUsd ?? 0, true)} />
          <MiniStat label="Liquidity" value={formatUsd(token?.liquidityUsd ?? 0, true)} />
          <MiniStat label="Volume" value={formatUsd(token?.volume24hUsd ?? 0, true)} />
          <MiniStat label="Age" value={formatAge(token?.ageMinutes ?? 0)} />
          <MiniStat label="Txns" value={formatCompactNumber(token?.txns24h ?? 0)} />
          <MiniStat label="Holders" value={String(stats.holderCount)} />
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <TokenAboutPanel
            name={token?.name ?? "GroundCover Demo"}
            symbol={token?.symbol ?? "DEMO"}
            stats={buildDemoAboutStats(token?.priceChange24h ?? 0)}
          />
          <TradingChart
            data={candles}
            timeframe={timeframe}
            onTimeframeChange={setTimeframe}
            loading={loading}
          />
          <DemoToolsPanel holders={holders} trades={trades} stats={stats} refreshKey={tradeTick} />
        </div>

        <DemoTradePanel priceUsd={priceUsd} onTrade={() => setTradeTick((value) => value + 1)} />
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-purple-900/20 bg-zinc-900/30 px-3 py-2">
      <p className="text-[10px] uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="font-mono text-sm text-zinc-100">{value}</p>
    </div>
  );
}

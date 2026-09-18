"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { countPersonasFromTrades } from "@/lib/audience/personas";
import { FileText, Loader2, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { DemoInsightXCorner } from "@/components/demo/DemoInsightXCorner";
import { DemoDraggableTerminal } from "@/components/demo/DemoDraggableTerminal";
import { DemoHolderBoard } from "@/components/demo/DemoHolderBoard";
import { DemoProChart } from "@/components/demo/DemoProChart";
import { DemoRightRail } from "@/components/demo/DemoRightRail";
import { DemoTradePanel } from "@/components/demo/DemoTradePanel";
import { DEMO_TOKEN } from "@/lib/demo/demo-coin";
import { DEMO_BOT_TICK_MS, rollDemoBotPulse } from "@/lib/demo/bot-trades";
import { applyDemoTradeToCandles, solNotionalFromTrade, type DemoTradeImpact } from "@/lib/demo/market";
import type { DemoHolder } from "@/lib/demo/holders";
import {
  DEFAULT_DEMO_LAYOUT,
  isPanelVisible,
  loadDemoLayout,
  saveDemoLayout,
  type DemoLayoutConfig,
  type DemoPanelId,
} from "@/lib/demo/layout-config";
import type { ChartTimeframe } from "@/lib/demo/types";
import type { DemoTrade } from "@/lib/demo/trades";
import type { OhlcvCandle, TokenDetail } from "@/lib/types";
import { formatAge, formatCompactNumber, formatPercent, formatUsd } from "@/lib/format";
import { percentColor } from "@/lib/utils";

const DEMO_MC_PER_PRICE = DEMO_TOKEN.marketCapUsd / DEMO_TOKEN.priceUsd;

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
  const [layout, setLayout] = useState<DemoLayoutConfig>(DEFAULT_DEMO_LAYOUT);

  useEffect(() => {
    setLayout(loadDemoLayout());
  }, []);
  const [editMode, setEditMode] = useState(false);
  const hasLoadedRef = useRef(false);
  const sessionStartRef = useRef(Date.now());
  const anchorPriceRef = useRef(DEMO_TOKEN.priceUsd);

  const loadDemo = useCallback(async () => {
    setError(null);
    if (!hasLoadedRef.current) setLoading(true);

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

      const seedPrice = json.candles?.[json.candles.length - 1]?.close ?? DEMO_TOKEN.priceUsd;
      sessionStartRef.current = Date.now();
      anchorPriceRef.current = seedPrice;
      setToken((current) => {
        const base = json.token ?? current ?? DEMO_TOKEN;
        return {
          ...base,
          priceUsd: seedPrice,
          marketCapUsd: seedPrice * DEMO_MC_PER_PRICE,
        };
      });
      setCandles(json.candles ?? []);
      setHolders(json.holders ?? []);
      setTrades(json.trades ?? []);
      if (json.stats) setStats(json.stats);
      hasLoadedRef.current = true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load demo coin");
    } finally {
      setLoading(false);
    }
  }, [timeframe]);

  useEffect(() => {
    loadDemo();
  }, [loadDemo]);

  useEffect(() => {
    saveDemoLayout(layout);
  }, [layout]);

  const applyMarketPulse = useCallback(
    (side: "buy" | "sell", solAmount: number) => {
      setCandles((previous) => {
        if (previous.length === 0) return previous;
        const { candles, priceUsd: nextPrice } = applyDemoTradeToCandles(
          previous,
          side,
          solAmount,
          timeframe,
        );
        setToken((current) =>
          current
            ? {
                ...current,
                priceUsd: nextPrice,
                marketCapUsd: nextPrice * DEMO_MC_PER_PRICE,
              }
            : current,
        );
        return candles;
      });
    },
    [timeframe],
  );

  const handleDemoTrade = useCallback(
    (trade: DemoTradeImpact) => {
      setTradeTick((value) => value + 1);
      const solAmount = solNotionalFromTrade(trade);
      applyMarketPulse(trade.side, solAmount);
      setToken((current) =>
        current
          ? {
              ...current,
              volume24hUsd: current.volume24hUsd + solAmount * 150,
              txns24h: current.txns24h + 1,
            }
          : current,
      );
    },
    [applyMarketPulse],
  );

  useEffect(() => {
    if (loading || candles.length === 0) return;

    let sequence = 0;
    const timer = window.setInterval(() => {
      sequence += 1;
      setCandles((previous) => {
        if (previous.length === 0) return previous;

        const startPrice = previous[previous.length - 1]?.close ?? DEMO_TOKEN.priceUsd;
        const pulse = rollDemoBotPulse(startPrice, sequence, {
          timeframe,
          elapsedMs: Date.now() - sessionStartRef.current,
          anchorPriceUsd: anchorPriceRef.current,
        });
        let nextCandles = previous;
        let nextPrice = startPrice;
        let volumeBump = 0;

        for (const trade of pulse.trades) {
          const result = applyDemoTradeToCandles(
            nextCandles,
            trade.side,
            trade.amountUsd / 150,
            timeframe,
          );
          nextCandles = result.candles;
          nextPrice = result.priceUsd;
          volumeBump += trade.amountUsd;
        }

        setToken((current) =>
          current
            ? {
                ...current,
                priceUsd: nextPrice,
                marketCapUsd: nextPrice * DEMO_MC_PER_PRICE,
                volume24hUsd: current.volume24hUsd + volumeBump,
                txns24h: current.txns24h + pulse.trades.length,
              }
            : current,
        );
        setTrades((current) => [...pulse.trades, ...current].slice(0, 80));
        setTradeTick((value) => value + pulse.trades.length);
        return nextCandles;
      });
    }, DEMO_BOT_TICK_MS);

    return () => window.clearInterval(timer);
  }, [loading, timeframe]);

  if (loading && !token) {
    return (
      <div className="flex justify-center py-16 text-zinc-500">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  const priceUsd = token?.priceUsd ?? 0;
  const liveTapeMix = useMemo(() => countPersonasFromTrades(trades.slice(0, 60)), [trades]);
  const chartHidden = !isPanelVisible(layout, "chart");
  const layoutControls = {
    layout,
    editMode,
    onEditModeChange: setEditMode,
    onLayoutChange: setLayout,
  };
  const panelCtx = {
    token,
    stats,
    candles,
    timeframe,
    setTimeframe,
    loading,
    holders,
    trades,
    priceUsd,
    tradeTick,
    liveTapeMix,
    setTradeTick,
    onDemoTrade: handleDemoTrade,
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-1 overflow-hidden px-2 py-1.5 lg:px-3 lg:py-2">
      {error && (
        <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-2 text-sm text-rose-300">
          {error}
        </div>
      )}

      {chartHidden && !editMode && (
        <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-4 py-2 text-sm text-amber-200">
          Chart panel is hidden. Click <strong>Customize</strong> to restore it.
        </div>
      )}

      <div className="rounded-md border border-zinc-700/40 bg-zinc-900/35 px-3 py-1.5 text-[11px] leading-snug text-zinc-500">
        Simulated market — persona-tagged fake flow (fan / casual / degen). Compare{' '}
        <strong className="font-medium text-zinc-400">Audience map</strong> on the right to Fomo-like
        apps vs GroundCover&apos;s fan-first target. Not real order flow.
      </div>

      <DemoTokenStrip token={token} stats={stats} />

      <div className="min-h-0 flex-1 overflow-hidden">
        <DemoDraggableTerminal
          layout={layout}
          editMode={editMode}
          onLayoutChange={setLayout}
          renderPanel={(panelId) => renderPanel(panelId, panelCtx, layoutControls)}
        />
      </div>

      <DemoLayoutFooter
        editMode={editMode}
        onEditModeChange={setEditMode}
        onLayoutChange={setLayout}
      />
    </div>
  );
}

interface PanelContext {
  token: TokenDetail | null;
  stats: {
    holderCount: number;
    top10Pct: number;
    sniperPct: number;
    devPct: number;
    lpPct: number;
  };
  candles: OhlcvCandle[];
  timeframe: ChartTimeframe;
  setTimeframe: (timeframe: ChartTimeframe) => void;
  loading: boolean;
  holders: DemoHolder[];
  trades: DemoTrade[];
  priceUsd: number;
  tradeTick: number;
  liveTapeMix: ReturnType<typeof countPersonasFromTrades>;
  setTradeTick: React.Dispatch<React.SetStateAction<number>>;
  onDemoTrade: (trade: DemoTradeImpact) => void;
}

function renderPanel(
  panelId: DemoPanelId,
  ctx: PanelContext,
  controls: {
    layout: DemoLayoutConfig;
    editMode: boolean;
    onEditModeChange: (next: boolean) => void;
    onLayoutChange: (layout: DemoLayoutConfig) => void;
  },
) {
  switch (panelId) {
    case "chart":
      return (
        <DemoProChart
          data={ctx.candles}
          timeframe={ctx.timeframe}
          onTimeframeChange={ctx.setTimeframe}
          loading={ctx.loading}
          liveMarket
          className="h-full border-b-0"
        />
      );
    case "holderBoard":
      return (
        <DemoHolderBoard
          holders={ctx.holders}
          trades={ctx.trades}
          priceUsd={ctx.priceUsd}
          layout={controls.layout}
          editMode={controls.editMode}
          onLayoutChange={controls.onLayoutChange}
          className="h-full border-0"
          compact
        />
      );
    case "rightRail":
      return (
        <DemoRightRail
          priceUsd={ctx.priceUsd}
          tradeTick={ctx.tradeTick}
          liveTapeMix={ctx.liveTapeMix}
          onTrade={ctx.onDemoTrade}
        />
      );
    case "trade":
      return (
        <div className="flex h-full min-h-0 flex-col overflow-hidden">
          <DemoTradePanel
            priceUsd={ctx.priceUsd}
            onTrade={ctx.onDemoTrade}
            compact
          />
        </div>
      );
    case "bubbleMap":
      return <DemoInsightXCorner refreshKey={ctx.tradeTick} />;
    default:
      return null;
  }
}

function DemoTokenStrip({
  token,
  stats,
}: {
  token: TokenDetail | null;
  stats: PanelContext["stats"];
}) {
  const priceUsd = token?.priceUsd ?? 0;

  return (
    <div className="shrink-0 overflow-hidden rounded-lg border border-zinc-800/40 bg-[#181818] px-2.5 py-1.5">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
        <div className="flex items-center gap-2">
          <div
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-amber-500/20 bg-amber-500/10 text-amber-400/90"
            title="Paper trading — no real SOL"
          >
            <FileText className="h-3.5 w-3.5" strokeWidth={2} />
          </div>
          <h1 className="text-xs font-semibold text-zinc-100">
            {token?.name ?? "GroundCover Demo"}{" "}
            <span className="text-zinc-500">({token?.symbol ?? "DEMO"})</span>
            <span className="ml-1.5 rounded border border-amber-500/20 bg-amber-500/10 px-1 py-px text-[9px] font-medium uppercase tracking-wide text-amber-400/90">
              Paper
            </span>
          </h1>
        </div>

        <div className="flex items-baseline gap-1.5">
          <p className="text-base font-semibold text-zinc-100">{formatUsd(priceUsd)}</p>
          <p className={`text-[10px] ${percentColor(token?.priceChange24h ?? 0)}`}>
            {formatPercent(token?.priceChange24h ?? 0)} 24h
          </p>
        </div>
      </div>

      <div className="mt-1.5 grid grid-cols-3 gap-1 sm:grid-cols-6">
        <MiniStat label="MC" value={formatUsd(token?.marketCapUsd ?? 0, true)} />
        <MiniStat label="Liquidity" value={formatUsd(token?.liquidityUsd ?? 0, true)} />
        <MiniStat label="Volume" value={formatUsd(token?.volume24hUsd ?? 0, true)} />
        <MiniStat label="Age" value={formatAge(token?.ageMinutes ?? 0)} />
        <MiniStat label="Txns" value={formatCompactNumber(token?.txns24h ?? 0)} />
        <MiniStat label="Holders" value={String(stats.holderCount)} />
      </div>
    </div>
  );
}

function DemoLayoutFooter({
  editMode,
  onEditModeChange,
  onLayoutChange,
}: {
  editMode: boolean;
  onEditModeChange: (next: boolean) => void;
  onLayoutChange: (layout: DemoLayoutConfig) => void;
}) {
  return (
    <div className="flex shrink-0 items-center justify-end gap-2 rounded-lg border border-zinc-800/40 bg-[#181818] px-2.5 py-1.5">
      <button
        type="button"
        onClick={() => onLayoutChange(DEFAULT_DEMO_LAYOUT)}
        className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700/50 bg-zinc-900/50 px-2.5 py-1 text-xs font-medium text-zinc-400 transition hover:border-zinc-600 hover:text-zinc-200"
        title="Reset layout"
      >
        <RotateCcw className="h-3 w-3" />
        Reset
      </button>
      <button
        type="button"
        onClick={() => onEditModeChange(!editMode)}
        className={cn(
          "rounded-md px-2.5 py-1 text-xs font-semibold transition",
          editMode
            ? "bg-zinc-200 text-black hover:bg-zinc-300"
            : "border border-zinc-600/50 bg-zinc-800/60 text-zinc-200 hover:bg-zinc-700/40",
        )}
      >
        {editMode ? "Done" : "Customize"}
      </button>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-zinc-800/40 bg-zinc-900/30 px-1.5 py-0.5">
      <p className="text-[8px] uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="font-mono text-[11px] text-zinc-100">{value}</p>
    </div>
  );
}

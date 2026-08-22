"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { LiveBubbleMap } from "@/components/holders/LiveBubbleMap";
import { DemoDraggableTerminal } from "@/components/demo/DemoDraggableTerminal";
import { DemoHolderBoard } from "@/components/demo/DemoHolderBoard";
import { DemoInsightsPanel } from "@/components/demo/DemoInsightsPanel";
import { DemoLayoutToolbar } from "@/components/demo/DemoLayoutToolbar";
import { DemoProChart } from "@/components/demo/DemoProChart";
import { DemoTradePanel } from "@/components/demo/DemoTradePanel";
import { DEMO_MINT } from "@/lib/demo/demo-coin";
import type { DemoHolder } from "@/lib/demo/holders";
import {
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
  const [layout, setLayout] = useState<DemoLayoutConfig>(() => loadDemoLayout());
  const [editMode, setEditMode] = useState(false);
  const [paletteDragId, setPaletteDragId] = useState<DemoPanelId | null>(null);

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

  useEffect(() => {
    saveDemoLayout(layout);
  }, [layout]);

  if (loading && !token) {
    return (
      <div className="flex justify-center py-16 text-zinc-500">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  const priceUsd = token?.priceUsd ?? 0;
  const chartHidden = !isPanelVisible(layout, "chart");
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
    setTradeTick,
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-2 overflow-hidden">
      {error && (
        <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-2 text-sm text-rose-300">
          {error}
        </div>
      )}

      {chartHidden && (
        <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-4 py-2 text-sm text-amber-200">
          Chart panel is hidden. Click <strong>Customize</strong>, then restore Chart from hidden panels.
        </div>
      )}

      <DemoTokenStrip token={token} stats={stats} />

      <div className="relative min-h-0 flex-1 overflow-hidden pb-12">
        <DemoDraggableTerminal
          layout={layout}
          editMode={editMode}
          paletteDragId={paletteDragId}
          onLayoutChange={setLayout}
          onPaletteDrop={() => setPaletteDragId(null)}
          renderPanel={(panelId) => renderPanel(panelId, panelCtx)}
        />

        <div className="pointer-events-none absolute right-0 bottom-0 z-40 w-full max-w-sm">
          <div className="pointer-events-auto">
            <DemoLayoutToolbar
              layout={layout}
              editMode={editMode}
              onEditModeChange={(next) => {
                setEditMode(next);
                if (!next) setPaletteDragId(null);
              }}
              onChange={setLayout}
              onPaletteDragStart={setPaletteDragId}
              floating
            />
          </div>
        </div>
      </div>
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
  setTradeTick: React.Dispatch<React.SetStateAction<number>>;
}

function renderPanel(panelId: DemoPanelId, ctx: PanelContext) {
  switch (panelId) {
    case "chart":
      return (
        <DemoProChart
          data={ctx.candles}
          timeframe={ctx.timeframe}
          onTimeframeChange={ctx.setTimeframe}
          loading={ctx.loading}
          className="h-full border-b-0"
        />
      );
    case "holderBoard":
      return <DemoHolderBoard holders={ctx.holders} trades={ctx.trades} className="h-full" />;
    case "trade":
      return (
        <div className="h-full min-h-0 overflow-hidden">
          <DemoTradePanel
            priceUsd={ctx.priceUsd}
            onTrade={() => ctx.setTradeTick((value) => value + 1)}
          />
        </div>
      );
    case "insights":
      return (
        <div className="flex h-full min-h-0 flex-col overflow-hidden">
          <DemoInsightsPanel stats={ctx.stats} />
        </div>
      );
    case "bubbleMap":
      return (
        <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-purple-900/25 bg-[#0a0a0f]">
          <div className="shrink-0 border-b border-purple-900/20 px-2 py-1 text-xs font-medium text-zinc-200">
            Bubble map
          </div>
          <div className="min-h-0 flex-1 overflow-hidden p-1">
            <LiveBubbleMap mint={DEMO_MINT} refreshKey={ctx.tradeTick} compact zoomable />
          </div>
        </div>
      );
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
    <div className="shrink-0 overflow-visible rounded-lg border border-purple-900/20 bg-[#0a0a0f] px-3 py-2">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-xs font-bold text-violet-300">
            DM
          </div>
          <h1 className="text-sm font-semibold text-zinc-100">
            {token?.name ?? "GroundCover Demo"}{" "}
            <span className="text-zinc-500">({token?.symbol ?? "DEMO"})</span>
          </h1>
        </div>

        <div className="flex items-baseline gap-2">
          <p className="text-lg font-semibold text-zinc-100">{formatUsd(priceUsd)}</p>
          <p className={`text-xs ${percentColor(token?.priceChange24h ?? 0)}`}>
            {formatPercent(token?.priceChange24h ?? 0)} 24h
          </p>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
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

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-purple-900/20 bg-zinc-900/30 px-2 py-1">
      <p className="text-[9px] uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="font-mono text-xs text-zinc-100">{value}</p>
    </div>
  );
}

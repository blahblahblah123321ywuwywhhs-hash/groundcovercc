"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { LiveBubbleMap } from "@/components/holders/LiveBubbleMap";
import { DemoHolderBoard } from "@/components/demo/DemoHolderBoard";
import { DemoInsightsPanel } from "@/components/demo/DemoInsightsPanel";
import { DemoLayoutToolbar } from "@/components/demo/DemoLayoutToolbar";
import { DemoProChart } from "@/components/demo/DemoProChart";
import { DemoTradePanel } from "@/components/demo/DemoTradePanel";
import { DEMO_MINT } from "@/lib/demo/demo-coin";
import type { DemoHolder } from "@/lib/demo/holders";
import {
  loadDemoLayout,
  saveDemoLayout,
  visiblePanelsInColumn,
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
  const mainPanels = visiblePanelsInColumn(layout, "main");
  const sidePanels = visiblePanelsInColumn(layout, "side");
  const chartHidden = layout.hidden.includes("chart");

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {error && (
        <div className="mb-3 rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {chartHidden && (
        <div className="mb-3 rounded-lg border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          Chart panel is hidden. Open Layout on the right and re-enable{" "}
          <strong>Chart</strong>, or click Reset.
        </div>
      )}

      <div className="grid min-h-0 flex-1 gap-0 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-h-0 flex-col overflow-hidden">
          {mainPanels.map((panelId) =>
            renderMainPanel(panelId, {
              token,
              stats,
              candles,
              timeframe,
              setTimeframe,
              loading,
              holders,
              trades,
              priceUsd,
            }),
          )}
        </div>

        <aside className="flex min-h-0 flex-col gap-3 border-t border-purple-900/20 bg-[#07070c] p-3 lg:border-l lg:border-t-0">
          {sidePanels.map((panelId) =>
            renderSidePanel(panelId, {
              priceUsd,
              stats,
              tradeTick,
              setTradeTick,
            }),
          )}
          <DemoLayoutToolbar layout={layout} onChange={setLayout} />
        </aside>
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
}

function renderMainPanel(panelId: DemoPanelId, ctx: PanelContext) {
  switch (panelId) {
    case "tokenStrip":
      return <DemoTokenStrip key={panelId} token={ctx.token} stats={ctx.stats} />;
    case "chart":
      return (
        <DemoProChart
          key={panelId}
          data={ctx.candles}
          timeframe={ctx.timeframe}
          onTimeframeChange={ctx.setTimeframe}
          loading={ctx.loading}
        />
      );
    case "holderBoard":
      return <DemoHolderBoard key={panelId} holders={ctx.holders} trades={ctx.trades} />;
    default:
      return null;
  }
}

function renderSidePanel(
  panelId: DemoPanelId,
  ctx: {
    priceUsd: number;
    stats: PanelContext["stats"];
    tradeTick: number;
    setTradeTick: React.Dispatch<React.SetStateAction<number>>;
  },
) {
  switch (panelId) {
    case "trade":
      return (
        <DemoTradePanel
          key={panelId}
          priceUsd={ctx.priceUsd}
          onTrade={() => ctx.setTradeTick((value) => value + 1)}
        />
      );
    case "insights":
      return <DemoInsightsPanel key={panelId} stats={ctx.stats} />;
    case "bubbleMap":
      return (
        <div
          key={panelId}
          className="min-h-[220px] flex-1 overflow-hidden rounded-xl border border-purple-900/25 bg-[#0a0a0f]"
        >
          <div className="border-b border-purple-900/20 px-3 py-2 text-sm font-medium text-zinc-200">
            Bubble map
          </div>
          <div className="h-[calc(100%-2.5rem)] min-h-[180px]">
            <LiveBubbleMap mint={DEMO_MINT} refreshKey={ctx.tradeTick} />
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
    <div className="border-b border-purple-900/20 bg-[#0a0a0f] px-4 py-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/15 text-base font-bold text-violet-300">
            DM
          </div>
          <div>
            <h1 className="text-xl font-semibold text-zinc-100">
              {token?.name ?? "GroundCover Demo"}{" "}
              <span className="text-zinc-500">({token?.symbol ?? "DEMO"})</span>
            </h1>
            <p className="mt-0.5 text-xs text-zinc-500">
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

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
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
    <div className="rounded-lg border border-purple-900/20 bg-zinc-900/30 px-3 py-2">
      <p className="text-[10px] uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="font-mono text-sm text-zinc-100">{value}</p>
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, BarChart3, Circle, Users } from "lucide-react";
import { LiveBubbleMap } from "@/components/holders/LiveBubbleMap";
import { DEMO_MINT } from "@/lib/demo/demo-coin";
import type { DemoHolder } from "@/lib/demo/holders";
import type { DemoTrade } from "@/lib/demo/trades";
import {
  loadTradeHistory,
  TRADE_HISTORY_EVENT,
  type TradeHistoryEntry,
} from "@/lib/trades/history";
import { formatCompactNumber, formatUsd } from "@/lib/format";
import { cn } from "@/lib/utils";

type ToolTab = "bubble" | "holders" | "trades" | "stats";

interface DemoToolsPanelProps {
  holders: DemoHolder[];
  trades: DemoTrade[];
  stats: {
    holderCount: number;
    top10Pct: number;
    sniperPct: number;
    devPct: number;
    lpPct: number;
  };
  refreshKey?: number;
}

const TABS: { id: ToolTab; label: string; icon: typeof Circle }[] = [
  { id: "bubble", label: "Bubble Map", icon: Circle },
  { id: "holders", label: "Holders", icon: Users },
  { id: "trades", label: "Trades", icon: Activity },
  { id: "stats", label: "Stats", icon: BarChart3 },
];

export function DemoToolsPanel({ holders, trades, stats, refreshKey = 0 }: DemoToolsPanelProps) {
  const [tab, setTab] = useState<ToolTab>("bubble");
  const [history, setHistory] = useState<TradeHistoryEntry[]>([]);

  useEffect(() => {
    const refresh = () =>
      setHistory(loadTradeHistory().filter((entry) => entry.practice && entry.symbol === "DEMO"));
    refresh();
    window.addEventListener(TRADE_HISTORY_EVENT, refresh);
    return () => window.removeEventListener(TRADE_HISTORY_EVENT, refresh);
  }, [refreshKey]);

  const mergedTrades = useMemo(
    () => [
      ...history.map((entry) => ({
        id: entry.id,
        side: entry.side,
        walletLabel: "You",
        amountUsd: entry.side === "buy" ? entry.amountIn * 150 : entry.amountOut * 150,
        timestamp: entry.timestamp,
        yours: true,
        pnlUsd: entry.pnlUsd,
      })),
      ...trades.map((trade) => ({ ...trade, yours: false, pnlUsd: undefined as number | undefined })),
    ].sort((a, b) => b.timestamp - a.timestamp),
    [history, trades],
  );

  return (
    <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4">
      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs transition",
              tab === id
                ? "border-violet-500/40 bg-violet-500/15 text-violet-200"
                : "border-purple-900/30 text-zinc-500 hover:text-zinc-300",
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === "bubble" && <LiveBubbleMap mint={DEMO_MINT} refreshKey={refreshKey} />}

      {tab === "holders" && (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="border-b border-purple-900/25 text-left text-xs text-zinc-500">
              <tr>
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">Holder</th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Balance</th>
                <th className="px-3 py-2">Value</th>
              </tr>
            </thead>
            <tbody>
              {holders.map((holder) => (
                <tr key={holder.address} className="border-b border-purple-900/15 last:border-b-0">
                  <td className="px-3 py-2 text-zinc-500">{holder.rank}</td>
                  <td className="px-3 py-2 text-zinc-200">{holder.displayName}</td>
                  <td className="px-3 py-2 capitalize text-violet-300">{holder.category}</td>
                  <td className="px-3 py-2 text-zinc-300">
                    {formatCompactNumber(holder.balanceTokens)} ({holder.percentOfSupply.toFixed(1)}%)
                  </td>
                  <td className="px-3 py-2 text-emerald-300">{formatUsd(holder.valueUsd, true)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "trades" && (
        <div className="space-y-2">
          {mergedTrades.map((trade) => (
            <div
              key={trade.id}
              className="flex items-center justify-between rounded-lg border border-purple-900/20 bg-zinc-900/30 px-3 py-2 text-xs"
            >
              <div>
                <span
                  className={cn(
                    "mr-2 font-semibold uppercase",
                    trade.side === "buy" ? "text-emerald-400" : "text-rose-400",
                  )}
                >
                  {trade.side}
                </span>
                <span className="text-zinc-400">
                  {trade.walletLabel}
                  {"yours" in trade && trade.yours ? " · you" : ""}
                </span>
              </div>
              <div className="text-right text-zinc-300">
                <p>{formatUsd(trade.amountUsd, true)}</p>
                {"pnlUsd" in trade && trade.pnlUsd != null && (
                  <p className={trade.pnlUsd >= 0 ? "text-emerald-400" : "text-rose-400"}>
                    {trade.pnlUsd >= 0 ? "+" : ""}
                    {formatUsd(trade.pnlUsd)}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "stats" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <StatCard label="Holders" value={String(stats.holderCount)} />
          <StatCard label="Top 10 hold" value={`${stats.top10Pct.toFixed(1)}%`} />
          <StatCard label="Sniper + bundler" value={`${stats.sniperPct.toFixed(1)}%`} />
          <StatCard label="Dev wallet" value={`${stats.devPct.toFixed(1)}%`} />
          <StatCard label="LP locked" value={`${stats.lpPct.toFixed(1)}%`} />
          <StatCard label="Your practice trades" value={String(history.length)} />
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-purple-900/20 bg-zinc-900/30 px-3 py-3">
      <p className="text-[10px] uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="mt-1 font-mono text-sm text-zinc-100">{value}</p>
    </div>
  );
}

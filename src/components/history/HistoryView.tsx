"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  getHistorySummary,
  loadTradeHistory,
  TRADE_HISTORY_EVENT,
  type TradeHistoryEntry,
} from "@/lib/trades/history";
import { formatUsd } from "@/lib/format";
import { cn, percentColor } from "@/lib/utils";

export function HistoryView({ embedded = false }: { embedded?: boolean }) {
  const [entries, setEntries] = useState<TradeHistoryEntry[]>([]);

  useEffect(() => {
    const refresh = () => setEntries(loadTradeHistory());
    refresh();
    window.addEventListener(TRADE_HISTORY_EVENT, refresh);
    return () => window.removeEventListener(TRADE_HISTORY_EVENT, refresh);
  }, []);

  const summary = useMemo(() => getHistorySummary(entries), [entries]);

  return (
    <div className="space-y-4">
      {!embedded && (
        <div>
          <h1 className="text-xl font-semibold text-zinc-100">Trade History</h1>
          <p className="text-sm text-zinc-500">
            Your wins, losses, buys, sells, and sends in one feed.
          </p>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Wins" value={String(summary.wins)} />
        <Stat label="Losses" value={String(summary.losses)} />
        <Stat label="Closed trades" value={String(summary.closed)} />
        <Stat
          label="Total PnL"
          value={formatUsd(summary.totalPnl)}
          valueClass={percentColor(summary.totalPnl)}
        />
      </div>

      {entries.length === 0 ? (
        <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] px-4 py-10 text-center text-sm text-zinc-500">
          No trades logged yet. Swaps, sends, and demo practice trades appear here.
        </div>
      ) : (
        <div className="space-y-2">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] px-4 py-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "text-xs font-semibold uppercase",
                        entry.side === "buy"
                          ? "text-emerald-400"
                          : entry.side === "send"
                            ? "text-amber-300"
                            : "text-rose-400",
                      )}
                    >
                      {entry.side}
                    </span>
                    <Link href={`/token/${entry.poolAddress}`} className="font-semibold text-zinc-100 hover:text-violet-300">
                      {entry.symbol}
                    </Link>
                    {entry.practice && (
                      <span className="rounded-full border border-sky-500/30 px-2 py-0.5 text-[10px] text-sky-300">
                        practice
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-zinc-500">
                    {entry.side === "send" ? (
                      <>
                        Sent {entry.amountIn.toFixed(4)} {entry.unitIn}
                        {entry.recipient ? ` to ${entry.recipient}` : ""}
                      </>
                    ) : (
                      <>
                        {entry.amountIn.toFixed(4)} {entry.unitIn} → {entry.amountOut.toFixed(4)}{" "}
                        {entry.unitOut}
                      </>
                    )}
                  </p>
                </div>
                <div className="text-right">
                  {entry.pnlUsd != null ? (
                    <p className={cn("font-mono text-sm", percentColor(entry.pnlPct ?? entry.pnlUsd))}>
                      {entry.pnlUsd >= 0 ? "+" : ""}
                      {formatUsd(entry.pnlUsd)}
                      {entry.pnlPct != null ? ` (${entry.pnlPct.toFixed(1)}%)` : ""}
                    </p>
                  ) : (
                    <p className="text-xs text-zinc-500">{new Date(entry.timestamp).toLocaleString()}</p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  valueClass = "text-zinc-100",
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="rounded-lg border border-purple-900/20 bg-zinc-900/30 px-3 py-3">
      <p className="text-[10px] uppercase tracking-wide text-zinc-500">{label}</p>
      <p className={cn("mt-1 font-mono text-sm", valueClass)}>{value}</p>
    </div>
  );
}

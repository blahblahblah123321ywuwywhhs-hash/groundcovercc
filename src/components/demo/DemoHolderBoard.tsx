"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { DemoHolder } from "@/lib/demo/holders";
import { HOLDER_CATEGORY_LABELS } from "@/lib/demo/holders";
import type { DemoTrade } from "@/lib/demo/trades";
import { formatCompactNumber, formatUsd } from "@/lib/format";
import { cn, percentColor } from "@/lib/utils";

type BoardTab = "positions" | "orders" | "holders" | "traders" | "dev";

interface DemoHolderBoardProps {
  holders: DemoHolder[];
  trades: DemoTrade[];
  className?: string;
  compact?: boolean;
}

export function DemoHolderBoard({ holders, trades, className, compact = false }: DemoHolderBoardProps) {
  const [tab, setTab] = useState<BoardTab>("positions");

  const tabs: { id: BoardTab; label: string; count?: number }[] = [
    { id: "positions", label: "Positions" },
    { id: "orders", label: "Orders" },
    { id: "holders", label: "Holders", count: 247 },
    { id: "traders", label: "Top Traders" },
    { id: "dev", label: "Dev Tokens", count: 14 },
  ];

  const rowLimit = compact ? 8 : 12;

  const rows = useMemo(() => {
    if (tab === "holders") return holders.slice(0, rowLimit).map(toHolderRow);
    if (tab === "traders") return trades.slice(0, rowLimit).map(toTraderRow);
    if (tab === "dev")
      return holders
        .filter((h) => h.category === "dev" || h.category === "lp")
        .slice(0, rowLimit)
        .map(toDevRow);
    if (tab === "orders") return trades.slice(0, rowLimit).map(toOrderRow);
    return holders.slice(0, rowLimit).map((holder, index) => toPositionRow(holder, index));
  }, [holders, tab, trades, rowLimit]);

  return (
    <div
      className={cn(
        "relative flex h-full min-h-0 flex-col overflow-hidden border border-purple-900/20 bg-[#07070c]",
        className,
      )}
    >
      <div className={cn("flex flex-wrap gap-0.5 border-b border-purple-900/20 px-2", compact ? "py-0.5" : "py-1")}>
        {tabs.map(({ id, label, count }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              "rounded-md font-medium transition",
              compact ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-1 text-[11px]",
              tab === id
                ? "bg-violet-500/15 text-violet-200"
                : "text-zinc-500 hover:bg-zinc-900/60 hover:text-zinc-300",
            )}
          >
            {label}
            {count != null && <span className="ml-1 text-zinc-600">({count})</span>}
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className={cn("min-h-0 flex-1", compact ? "overflow-auto" : "overflow-auto")}>
        <table className={cn("min-w-full text-left", compact ? "text-[10px]" : "text-xs")}>
          <thead className="sticky top-0 bg-[#0a0a0f] text-zinc-500">
            <tr>
              {columnsForTab(tab).map((col) => (
                <th key={col} className={cn("whitespace-nowrap px-2 font-medium", compact ? "py-0.5" : "py-1")}>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-purple-900/10 hover:bg-zinc-900/30">
                {row.cells.map((cell, index) => (
                  <td
                    key={`${row.id}-${index}`}
                    className={cn(
                      "whitespace-nowrap px-2 text-zinc-300",
                      compact ? "py-0.5" : "py-1",
                      cell.className,
                    )}
                  >
                    {cell.value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}

function columnsForTab(tab: BoardTab): string[] {
  switch (tab) {
    case "positions":
      return ["Wallet", "SOL Balance", "Bought", "Sold", "U. PnL", "Remaining"];
    case "orders":
      return ["Wallet", "Side", "Size", "Price", "Status", "Time"];
    case "holders":
      return ["Wallet", "SOL Balance", "Bought", "Sold", "U. PnL", "Remaining", "Funding", "Held"];
    case "traders":
      return ["Wallet", "Volume", "Trades", "Win rate", "PnL"];
    default:
      return ["Token", "Type", "Supply %", "Value", "Status"];
  }
}

interface RowData {
  id: string;
  cells: { value: ReactNode; className?: string }[];
}

function toHolderRow(holder: DemoHolder): RowData {
  const pnl = (Math.random() - 0.35) * holder.valueUsd * 0.2;
  return {
    id: holder.address,
    cells: [
      { value: holder.displayName, className: "text-zinc-100" },
      { value: `${(Math.random() * 40 + 2).toFixed(2)} SOL`, className: "font-mono" },
      { value: formatUsd(holder.valueUsd * 0.6, true), className: "font-mono text-emerald-400/90" },
      { value: formatUsd(holder.valueUsd * 0.15, true), className: "font-mono text-rose-400/90" },
      { value: formatUsd(pnl, true), className: cn("font-mono", percentColor(pnl)) },
      { value: `${formatCompactNumber(holder.balanceTokens)} DEMO`, className: "font-mono" },
      { value: "Binance", className: "text-zinc-500" },
      { value: `${holder.percentOfSupply.toFixed(1)}% · 14d`, className: "text-zinc-500" },
    ],
  };
}

function toTraderRow(trade: DemoTrade, index: number): RowData {
  const pnl = trade.side === "buy" ? trade.amountUsd * 0.12 : -trade.amountUsd * 0.08;
  return {
    id: trade.id,
    cells: [
      { value: trade.walletLabel, className: "text-zinc-100" },
      { value: formatUsd(trade.amountUsd * (3 + index), true), className: "font-mono" },
      { value: String(12 + index * 3), className: "font-mono" },
      { value: `${(48 + index * 3) % 70}%`, className: "font-mono" },
      { value: formatUsd(pnl, true), className: cn("font-mono", percentColor(pnl)) },
    ],
  };
}

function toDevRow(holder: DemoHolder): RowData {
  return {
    id: holder.address,
    cells: [
      { value: holder.displayName, className: "text-zinc-100" },
      { value: HOLDER_CATEGORY_LABELS[holder.category], className: "capitalize text-violet-300" },
      { value: `${holder.percentOfSupply.toFixed(1)}%`, className: "font-mono" },
      { value: formatUsd(holder.valueUsd, true), className: "font-mono" },
      { value: holder.category === "lp" ? "Locked" : "Vesting", className: "text-emerald-400" },
    ],
  };
}

function toOrderRow(trade: DemoTrade): RowData {
  return {
    id: `order-${trade.id}`,
    cells: [
      { value: trade.walletLabel, className: "text-zinc-100" },
      { value: trade.side.toUpperCase(), className: trade.side === "buy" ? "text-emerald-400" : "text-rose-400" },
      { value: formatUsd(trade.amountUsd, true), className: "font-mono" },
      { value: "$0.0042", className: "font-mono" },
      { value: "Open", className: "text-amber-300" },
      { value: "2m ago", className: "text-zinc-500" },
    ],
  };
}

function heldDaysBadge(days: string) {
  return (
    <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-fuchsia-500/20 px-1 text-[9px] font-semibold text-fuchsia-200 ring-1 ring-fuchsia-400/35">
      {days}
    </span>
  );
}

function toPositionRow(holder: DemoHolder, index: number): RowData {
  const pnl = holder.valueUsd * 0.08;
  const heldDays = ["3d", "7d", "14d", "21d", "1d"][index % 5];
  return {
    id: `pos-${holder.address}`,
    cells: [
      { value: holder.displayName, className: "text-zinc-100" },
      { value: `${(Math.random() * 20 + 1).toFixed(2)} SOL`, className: "font-mono" },
      { value: formatUsd(holder.valueUsd * 0.5, true), className: "font-mono" },
      { value: formatUsd(holder.valueUsd * 0.1, true), className: "font-mono" },
      { value: formatUsd(pnl, true), className: cn("font-mono", percentColor(pnl)) },
      {
        value: (
          <span className="inline-flex items-center gap-1.5">
            {heldDaysBadge(heldDays)}
            <span className="font-mono text-zinc-300">{formatCompactNumber(holder.balanceTokens)}</span>
          </span>
        ),
      },
    ],
  };
}

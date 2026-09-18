"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { GripVertical, X } from "lucide-react";
import type { DemoHolder } from "@/lib/demo/holders";
import { HOLDER_CATEGORY_LABELS } from "@/lib/demo/holders";
import { AUDIENCE_PERSONAS, personaFromWalletLabel } from "@/lib/audience/personas";
import type { DemoTrade } from "@/lib/demo/trades";
import {
  computeDemoPnl,
  DEMO_PORTFOLIO_CHANGED_EVENT,
  loadDemoPortfolio,
  type DemoPortfolio,
} from "@/lib/demo/portfolio";
import {
  HOLDER_BOARD_TAB_LABELS,
  hiddenHolderBoardTabs,
  hideHolderBoardTab,
  reorderHolderBoardTabs,
  showHolderBoardTab,
  visibleHolderBoardTabs,
  type DemoLayoutConfig,
  type HolderBoardTabId,
} from "@/lib/demo/layout-config";
import { formatCompactNumber, formatUsd } from "@/lib/format";
import { cn, pnlColor } from "@/lib/utils";

interface DemoHolderBoardProps {
  holders: DemoHolder[];
  trades: DemoTrade[];
  priceUsd: number;
  layout: DemoLayoutConfig;
  editMode?: boolean;
  onLayoutChange?: (layout: DemoLayoutConfig) => void;
  className?: string;
  compact?: boolean;
}

const TAB_COUNTS: Partial<Record<HolderBoardTabId, number>> = {
  holders: 247,
  dev: 14,
};

const MIN_ROW_PX = { compact: 22, full: 28 } as const;

export function DemoHolderBoard({
  holders,
  trades,
  priceUsd,
  layout,
  editMode = false,
  onLayoutChange,
  className,
  compact = false,
}: DemoHolderBoardProps) {
  const tabs = visibleHolderBoardTabs(layout);
  const hiddenTabs = hiddenHolderBoardTabs(layout);
  const [tab, setTab] = useState<HolderBoardTabId>(tabs[0]?.id ?? "positions");
  const [dragTabId, setDragTabId] = useState<HolderBoardTabId | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [bodyHeight, setBodyHeight] = useState(0);
  const [portfolio, setPortfolio] = useState<DemoPortfolio | null>(null);

  useEffect(() => {
    const refresh = () => setPortfolio(loadDemoPortfolio());
    refresh();
    window.addEventListener(DEMO_PORTFOLIO_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(DEMO_PORTFOLIO_CHANGED_EVENT, refresh);
  }, []);

  const pnl = computeDemoPnl(portfolio ?? loadDemoPortfolio(), priceUsd);

  useEffect(() => {
    const node = bodyRef.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      setBodyHeight(entry.contentRect.height);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!tabs.some((entry) => entry.id === tab)) {
      setTab(tabs[0]?.id ?? "positions");
    }
  }, [tab, tabs]);

  const minRowPx = compact ? MIN_ROW_PX.compact : MIN_ROW_PX.full;
  const maxRows = Math.max(1, bodyHeight > 0 ? Math.floor(bodyHeight / minRowPx) : 1);

  const allRows = useMemo(() => {
    if (tab === "holders") return holders.map(toHolderRow);
    if (tab === "traders") return trades.map(toTraderRow);
    if (tab === "dev")
      return holders.filter((h) => h.category === "dev" || h.category === "lp").map(toDevRow);
    if (tab === "orders") return trades.map(toOrderRow);
    if (tab === "positions") {
      const pf = portfolio ?? loadDemoPortfolio();
      const rows: RowData[] = [];
      if (pf.demoTokens > 0) rows.push(toUserPositionRow(pf, priceUsd));
      rows.push(...holders.map((holder, index) => toPositionRow(holder, index)));
      return rows;
    }
    return holders.map((holder, index) => toPositionRow(holder, index));
  }, [holders, portfolio, priceUsd, tab, trades]);

  const rows = useMemo(() => allRows.slice(0, maxRows), [allRows, maxRows]);
  const columns = columnsForTab(tab);

  const moveTab = (fromId: HolderBoardTabId, toId: HolderBoardTabId) => {
    if (!onLayoutChange || fromId === toId) return;
    onLayoutChange(reorderHolderBoardTabs(layout, fromId, toId));
  };

  return (
    <div
      className={cn(
        "relative flex h-full min-h-0 flex-col overflow-hidden border border-zinc-800/40 bg-app-table",
        className,
      )}
    >
      <div
        className={cn(
          "relative z-10 flex items-center justify-between gap-2 border-b border-zinc-800/40 px-2",
          compact ? "py-0.5" : "py-1",
          editMode && "bg-zinc-200/[0.04]",
        )}
      >
        <div className="flex min-w-0 flex-wrap gap-0.5">
        {tabs.map(({ id }) => {
          const label = HOLDER_BOARD_TAB_LABELS[id];
          const count = TAB_COUNTS[id];
          const dragging = dragTabId === id;

          return (
            <button
              key={id}
              type="button"
              draggable={editMode}
              onClick={() => {
                if (!editMode) setTab(id);
              }}
              onDragStart={(event) => {
                if (!editMode) return;
                setDragTabId(id);
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", id);
              }}
              onDragEnd={() => setDragTabId(null)}
              onDragOver={(event) => {
                if (!editMode || !dragTabId) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
              }}
              onDrop={(event) => {
                if (!editMode || !dragTabId) return;
                event.preventDefault();
                moveTab(dragTabId, id);
                setDragTabId(null);
              }}
              className={cn(
                "inline-flex items-center gap-1 rounded-md font-medium transition",
                compact ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-1 text-[11px]",
                tab === id && !editMode
                  ? "bg-zinc-800/60 text-zinc-200"
                  : "text-zinc-500 hover:bg-zinc-900/60 hover:text-zinc-300",
                editMode && "cursor-grab border border-dashed border-zinc-600/50 bg-zinc-800/50 text-zinc-100 active:cursor-grabbing",
                dragging && "opacity-50",
              )}
            >
              {editMode && <GripVertical className="h-3 w-3 shrink-0 text-zinc-300/80" />}
              {label}
              {count != null && <span className="ml-1 text-zinc-600">({count})</span>}
              {editMode && tabs.length > 1 && (
                <span
                  role="button"
                  tabIndex={0}
                  aria-label={`Hide ${label} tab`}
                  className="ml-0.5 shrink-0 rounded p-0.5 text-zinc-400 transition hover:bg-rose-500/20 hover:text-rose-300"
                  onClick={(event) => {
                    event.stopPropagation();
                    onLayoutChange?.(hideHolderBoardTab(layout, id));
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      event.stopPropagation();
                      onLayoutChange?.(hideHolderBoardTab(layout, id));
                    }
                  }}
                >
                  <X className="h-3 w-3" />
                </span>
              )}
            </button>
          );
        })}
          {editMode &&
            hiddenTabs.map(({ id }) => (
              <button
                key={`restore-${id}`}
                type="button"
                onClick={() => onLayoutChange?.(showHolderBoardTab(layout, id))}
                className="inline-flex items-center rounded-md border border-dashed border-zinc-600/50 bg-zinc-800/50 px-1.5 py-0.5 text-[10px] font-medium text-zinc-200 hover:bg-zinc-700/40"
              >
                + {HOLDER_BOARD_TAB_LABELS[id]}
              </button>
            ))}
        </div>

        <div
          className={cn(
            "shrink-0 rounded-md border px-2 py-0.5 text-right",
            pnl.totalUsd >= 0
              ? "border-emerald-500/25 bg-emerald-500/10"
              : "border-rose-500/25 bg-rose-500/10",
            compact ? "text-[10px]" : "text-[11px]",
          )}
        >
          <p className="text-[8px] uppercase tracking-wide text-zinc-500">Your PnL</p>
          <p className={cn("font-mono font-semibold", pnlColor(pnl.totalUsd))}>
            {formatUsd(pnl.totalUsd, true)}
            <span className="ml-1 font-normal text-zinc-400">
              ({pnl.totalPct >= 0 ? "+" : ""}
              {pnl.totalPct.toFixed(1)}%)
            </span>
          </p>
        </div>
      </div>

      <div ref={bodyRef} className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div
          className={cn(
            "grid shrink-0 bg-app-panel text-zinc-500",
            compact ? "text-[10px]" : "text-xs",
          )}
          style={{ gridTemplateColumns: gridColumns(columns.length) }}
        >
          {columns.map((col) => (
            <div key={col} className={cn("whitespace-nowrap px-2 font-medium", compact ? "py-0.5" : "py-1")}>
              {col}
            </div>
          ))}
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {rows.map((row) => (
            <div
              key={row.id}
              className="grid min-h-0 flex-1 items-center border-t border-zinc-800/25 hover:bg-zinc-900/30"
              style={{ gridTemplateColumns: gridColumns(columns.length) }}
            >
              {row.cells.map((cell, index) => (
                <div
                  key={`${row.id}-${index}`}
                  className={cn(
                    "truncate whitespace-nowrap px-2 text-zinc-300",
                    compact ? "text-[10px]" : "text-xs",
                    cell.className,
                  )}
                >
                  {cell.value}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function gridColumns(count: number): string {
  return `repeat(${count}, minmax(0, 1fr))`;
}

function columnsForTab(tab: HolderBoardTabId): string[] {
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
      { value: formatUsd(pnl, true), className: cn("font-mono font-medium", pnlColor(pnl)) },
      { value: `${formatCompactNumber(holder.balanceTokens)} DEMO`, className: "font-mono" },
      { value: "Binance", className: "text-zinc-500" },
      { value: `${holder.percentOfSupply.toFixed(1)}% · 14d`, className: "text-zinc-500" },
    ],
  };
}

function toTraderRow(trade: DemoTrade, index: number): RowData {
  const pnl = trade.side === "buy" ? trade.amountUsd * 0.12 : -trade.amountUsd * 0.08;
  const personaId = trade.personaId ?? personaFromWalletLabel(trade.walletLabel);
  const personaLabel = AUDIENCE_PERSONAS[personaId].shortLabel;
  return {
    id: trade.id,
    cells: [
      {
        value: `${trade.walletLabel} · ${personaLabel}`,
        className: "text-zinc-100",
      },
      { value: formatUsd(trade.amountUsd * (3 + index), true), className: "font-mono" },
      { value: String(12 + index * 3), className: "font-mono" },
      { value: `${(48 + index * 3) % 70}%`, className: "font-mono" },
      { value: formatUsd(pnl, true), className: cn("font-mono font-medium", pnlColor(pnl)) },
    ],
  };
}

function toDevRow(holder: DemoHolder): RowData {
  return {
    id: holder.address,
    cells: [
      { value: holder.displayName, className: "text-zinc-100" },
      { value: HOLDER_CATEGORY_LABELS[holder.category], className: "capitalize text-zinc-300" },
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

function toUserPositionRow(portfolio: DemoPortfolio, priceUsd: number): RowData {
  const pnl = computeDemoPnl(portfolio, priceUsd);
  return {
    id: "your-practice-position",
    cells: [
      { value: "You (practice)", className: "text-zinc-200 font-medium" },
      { value: `${portfolio.sol.toFixed(4)} SOL`, className: "font-mono" },
      { value: formatUsd(portfolio.costBasisUsd, true), className: "font-mono text-emerald-400/90" },
      { value: formatUsd(Math.max(0, portfolio.realizedPnlUsd), true), className: "font-mono text-rose-400/90" },
      { value: formatUsd(pnl.unrealizedUsd, true), className: cn("font-mono font-medium", pnlColor(pnl.unrealizedUsd)) },
      {
        value: formatCompactNumber(portfolio.demoTokens),
        className: "font-mono text-zinc-300",
      },
    ],
  };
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
      { value: formatUsd(pnl, true), className: cn("font-mono font-medium", pnlColor(pnl)) },
      {
        value: `${formatCompactNumber(holder.balanceTokens)} · ${heldDays}`,
        className: "font-mono text-zinc-300",
      },
    ],
  };
}

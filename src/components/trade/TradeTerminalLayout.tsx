"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface TradeTerminalLayoutProps {
  mint: string;
  symbol: string;
  bubbleMap?: ReactNode;
  chart: ReactNode;
  tradePanel: ReactNode;
  className?: string;
}

/** Plus500-style: holder bubbles on top, chart below, buy panel pinned on the right. */
export function TradeTerminalLayout({
  symbol,
  bubbleMap,
  chart,
  tradePanel,
  className,
}: TradeTerminalLayoutProps) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-purple-900/25 bg-[#07070c]",
        className,
      )}
    >
      <div className="flex min-h-[640px] flex-col xl:flex-row">
        <div className="flex min-w-0 flex-1 flex-col">
          {bubbleMap && (
            <div className="border-b border-purple-900/20 bg-[#0a0a0f] px-3 py-2">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
                    Holder map
                  </p>
                  <p className="text-xs text-zinc-400">
                    {symbol} · Bubblemaps + live clusters (Axiom-style)
                  </p>
                </div>
              </div>
              {bubbleMap}
            </div>
          )}

          <div className="flex min-h-[420px] flex-1 flex-col border-purple-900/20 xl:border-b-0">
            {chart}
          </div>
        </div>

        <aside className="flex w-full shrink-0 flex-col border-t border-purple-900/20 bg-[#0a0a0f] xl:w-[min(100%,380px)] xl:border-l xl:border-t-0">
          <div className="sticky top-0 z-10 border-b border-purple-900/20 px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">Trade</p>
            <p className="text-sm font-medium text-zinc-100">{symbol}</p>
          </div>
          <div className="flex-1 overflow-y-auto p-4">{tradePanel}</div>
        </aside>
      </div>
    </div>
  );
}

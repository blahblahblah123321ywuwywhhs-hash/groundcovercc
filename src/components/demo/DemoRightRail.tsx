"use client";

import { DemoInsightXCorner } from "@/components/demo/DemoInsightXCorner";
import { DemoTradePanel } from "@/components/demo/DemoTradePanel";
import type { DemoTradeImpact } from "@/lib/demo/market";

interface DemoRightRailProps {
  priceUsd: number;
  tradeTick: number;
  onTrade: (trade: DemoTradeImpact) => void;
}

/** Trade panel scrolls; Insight X sits below without clipping swap controls. */
export function DemoRightRail({ priceUsd, tradeTick, onTrade }: DemoRightRailProps) {
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-zinc-800/40 bg-[#181818]">
      <div className="min-h-0 shrink-0 overflow-y-auto border-b border-zinc-800/40">
        <DemoTradePanel priceUsd={priceUsd} onTrade={onTrade} compact />
      </div>

      <DemoInsightXCorner refreshKey={tradeTick} className="min-h-[140px] flex-1" />
    </div>
  );
}

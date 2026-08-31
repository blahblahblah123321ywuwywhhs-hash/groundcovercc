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
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-purple-900/25 bg-[#0a0a0f]">
      <div className="min-h-0 shrink-0 overflow-y-auto border-b border-purple-900/20">
        <DemoTradePanel priceUsd={priceUsd} onTrade={onTrade} compact />
      </div>

      <DemoInsightXCorner refreshKey={tradeTick} className="min-h-[140px] flex-1" />
    </div>
  );
}

"use client";

import { DemoInsightXCorner } from "@/components/demo/DemoInsightXCorner";
import { DemoTradePanel } from "@/components/demo/DemoTradePanel";
import type { DemoTradeImpact } from "@/lib/demo/market";

interface DemoRightRailProps {
  priceUsd: number;
  tradeTick: number;
  onTrade: (trade: DemoTradeImpact) => void;
}

/** Fills remaining rail height below trade panel. */
export function DemoRightRail({ priceUsd, tradeTick, onTrade }: DemoRightRailProps) {
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-purple-900/25 bg-[#0a0a0f]">
      <DemoTradePanel priceUsd={priceUsd} onTrade={onTrade} compact />

      <DemoInsightXCorner refreshKey={tradeTick} className="min-h-0 flex-1 border-t border-purple-900/20" />
    </div>
  );
}

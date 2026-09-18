"use client";

import { DemoAudiencePanel } from "@/components/demo/DemoAudiencePanel";
import { DemoInsightXCorner } from "@/components/demo/DemoInsightXCorner";
import { DemoTradePanel } from "@/components/demo/DemoTradePanel";
import type { AudienceMixSegment } from "@/lib/audience/personas";
import type { DemoTradeImpact } from "@/lib/demo/market";

interface DemoRightRailProps {
  priceUsd: number;
  tradeTick: number;
  liveTapeMix: AudienceMixSegment[];
  onTrade: (trade: DemoTradeImpact) => void;
}

/** Trade panel scrolls; Insight X sits below without clipping swap controls. */
export function DemoRightRail({
  priceUsd,
  tradeTick,
  liveTapeMix,
  onTrade,
}: DemoRightRailProps) {
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-zinc-800/40 bg-[#181818]">
      <div className="min-h-0 shrink-0 overflow-y-auto border-b border-zinc-800/40">
        <DemoTradePanel priceUsd={priceUsd} onTrade={onTrade} compact />
      </div>

      <DemoInsightXCorner refreshKey={tradeTick} className="min-h-[120px] shrink-0" />
      <DemoAudiencePanel liveTapeMix={liveTapeMix} className="min-h-0 shrink-0 overflow-y-auto" />
    </div>
  );
}

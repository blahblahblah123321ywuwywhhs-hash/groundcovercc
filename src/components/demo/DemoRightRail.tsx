"use client";

import { DemoInsightXCorner } from "@/components/demo/DemoInsightXCorner";
import { DemoSocialLogos } from "@/components/demo/DemoSocialLogos";
import { DemoTradePanel } from "@/components/demo/DemoTradePanel";

interface DemoRightRailProps {
  priceUsd: number;
  tradeTick: number;
  onTrade: () => void;
}

/** Trade + bubble map stack; socials pinned to the bottom at fixed size. */
export function DemoRightRail({ priceUsd, tradeTick, onTrade }: DemoRightRailProps) {
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <DemoTradePanel priceUsd={priceUsd} onTrade={onTrade} compact />
      </div>

      <div className="shrink-0">
        <DemoInsightXCorner refreshKey={tradeTick} />
      </div>

      <DemoSocialLogos className="shrink-0 border-t border-zinc-600/50 bg-[#0a0a0f]" />
    </div>
  );
}

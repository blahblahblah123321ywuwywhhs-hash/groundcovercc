"use client";

import { useState } from "react";
import { InsightXBubbleMap } from "@/components/holders/InsightXBubbleMap";
import { LiveBubbleMap } from "@/components/holders/LiveBubbleMap";
import { DemoSocialLogos } from "@/components/demo/DemoSocialLogos";
import { DEMO_MINT } from "@/lib/demo/demo-coin";
import { cn } from "@/lib/utils";

type CornerTab = "insightx" | "bmtools";

interface DemoInsightXCornerProps {
  refreshKey?: number;
}

export function DemoInsightXCorner({ refreshKey = 0 }: DemoInsightXCornerProps) {
  const [tab, setTab] = useState<CornerTab>("insightx");

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-purple-900/25 bg-[#0a0a0f]">
      <div className="flex shrink-0 gap-0.5 border-b border-purple-900/20 p-1">
        {(
          [
            { id: "insightx" as const, label: "Insight X" },
            { id: "bmtools" as const, label: "Other bm tools" },
          ] as const
        ).map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              "rounded-md px-2 py-1 text-[11px] font-medium transition",
              tab === id
                ? "bg-violet-500/15 text-violet-200"
                : "text-zinc-500 hover:bg-zinc-900/60 hover:text-zinc-300",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-hidden p-1">
        {tab === "insightx" ? (
          <InsightXBubbleMap mint={DEMO_MINT} refreshKey={refreshKey} compact />
        ) : (
          <LiveBubbleMap mint={DEMO_MINT} refreshKey={refreshKey} compact zoomable defaultView="live" />
        )}
      </div>

      <DemoSocialLogos />
    </div>
  );
}

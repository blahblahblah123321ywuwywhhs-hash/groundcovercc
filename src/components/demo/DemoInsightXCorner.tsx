"use client";

import { useState } from "react";
import { InsightXBubbleMap } from "@/components/holders/InsightXBubbleMap";
import { LiveBubbleMap } from "@/components/holders/LiveBubbleMap";
import { DEMO_MINT } from "@/lib/demo/demo-coin";
import { cn } from "@/lib/utils";

type CornerTab = "insightx" | "bmtools";

interface DemoInsightXCornerProps {
  refreshKey?: number;
  className?: string;
}

export function DemoInsightXCorner({ refreshKey = 0, className }: DemoInsightXCornerProps) {
  const [tab, setTab] = useState<CornerTab>("insightx");

  return (
    <div className={cn("flex min-h-0 flex-col overflow-hidden bg-[#0a0a0f]", className)}>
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
              "rounded-md px-2 py-0.5 text-[10px] font-medium transition",
              tab === id
                ? "bg-violet-500/15 text-violet-200"
                : "text-zinc-500 hover:bg-zinc-900/60 hover:text-zinc-300",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1 flex-col p-1">
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-md border border-purple-900/20 bg-[#06060a]">
          {tab === "insightx" ? (
            <InsightXBubbleMap mint={DEMO_MINT} refreshKey={refreshKey} compact fill />
          ) : (
            <LiveBubbleMap
              mint={DEMO_MINT}
              refreshKey={refreshKey}
              compact
              fill
              zoomable
              defaultView="live"
            />
          )}
        </div>
      </div>
    </div>
  );
}

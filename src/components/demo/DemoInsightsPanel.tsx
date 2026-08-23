"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface DemoInsightsPanelProps {
  stats: {
    holderCount: number;
    top10Pct: number;
    sniperPct: number;
    devPct: number;
    lpPct: number;
  };
  className?: string;
}

export function DemoInsightsPanel({ stats, className }: DemoInsightsPanelProps) {
  const [open, setOpen] = useState(true);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-lg border border-purple-900/25 bg-[#0a0a0f] px-2 py-1 text-[11px] text-zinc-500 hover:text-zinc-300"
      >
        Show insights
      </button>
    );
  }

  return (
    <div className={cn("rounded-lg border border-purple-900/25 bg-[#0a0a0f] p-2", className)}>
      <div className="mb-1.5 flex items-center justify-between">
        <h3 className="text-xs font-medium text-zinc-200">Insight</h3>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded p-0.5 text-zinc-500 hover:bg-zinc-900/60 hover:text-zinc-300"
          aria-label="Close insights"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-1">
        <InsightStat label="Holders" value={String(stats.holderCount)} />
        <InsightStat label="Top 10" value={`${stats.top10Pct.toFixed(1)}%`} />
        <InsightStat label="Snipers" value={`${stats.sniperPct.toFixed(1)}%`} />
        <InsightStat label="Dev" value={`${stats.devPct.toFixed(1)}%`} />
        <InsightStat label="LP lock" value={`${stats.lpPct.toFixed(1)}%`} className="col-span-2" />
      </div>
    </div>
  );
}

function InsightStat({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={cn("rounded-md border border-purple-900/20 bg-zinc-900/30 px-2 py-1", className)}>
      <p className="text-[9px] uppercase tracking-wide text-zinc-600">{label}</p>
      <p className="font-mono text-xs text-zinc-100">{value}</p>
    </div>
  );
}

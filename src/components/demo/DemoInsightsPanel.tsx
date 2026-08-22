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
}

export function DemoInsightsPanel({ stats }: DemoInsightsPanelProps) {
  const [open, setOpen] = useState(true);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] px-3 py-2 text-xs text-zinc-500 hover:text-zinc-300"
      >
        Show insights
      </button>
    );
  }

  return (
    <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-3">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-medium text-zinc-200">Insight</h3>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded p-1 text-zinc-500 hover:bg-zinc-900/60 hover:text-zinc-300"
          aria-label="Close insights"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <InsightStat label="Holders" value={String(stats.holderCount)} />
        <InsightStat label="Top 10" value={`${stats.top10Pct.toFixed(1)}%`} />
        <InsightStat label="Snipers" value={`${stats.sniperPct.toFixed(1)}%`} />
        <InsightStat label="Dev" value={`${stats.devPct.toFixed(1)}%`} />
        <InsightStat label="LP lock" value={`${stats.lpPct.toFixed(1)}%`} className="col-span-2" />
      </div>
      <p className="mt-3 rounded-lg border border-purple-900/20 bg-zinc-900/30 px-2.5 py-2 text-[11px] leading-relaxed text-zinc-500">
        Other bm tools — holder concentration, sniper share, and LP lock at a glance.
      </p>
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
    <div className={cn("rounded-lg border border-purple-900/20 bg-zinc-900/30 px-2.5 py-2", className)}>
      <p className="text-[10px] uppercase tracking-wide text-zinc-600">{label}</p>
      <p className="font-mono text-sm text-zinc-100">{value}</p>
    </div>
  );
}

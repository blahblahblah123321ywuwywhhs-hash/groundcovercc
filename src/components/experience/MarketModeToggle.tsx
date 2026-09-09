"use client";

import Link from "next/link";
import { LineChart, Lock, Layers } from "lucide-react";
import {
  MARKET_MODE_COPY,
  unlockChartMarket,
  type MarketMode,
} from "@/lib/experience/market-modes";
import { cn } from "@/lib/utils";

interface MarketModeToggleProps {
  mode: MarketMode;
  chartUnlocked: boolean;
  onModeChange: (mode: MarketMode) => void;
  onUnlock?: () => void;
  className?: string;
  showPracticeHint?: boolean;
}

export function MarketModeToggle({
  mode,
  chartUnlocked,
  onModeChange,
  onUnlock,
  className,
  showPracticeHint = true,
}: MarketModeToggleProps) {
  const tryChart = () => {
    if (chartUnlocked) {
      onModeChange("chart");
      return;
    }
    const ok = window.confirm(
      "Chart market has fast price moves — degens trade here.\n\nFan rules still apply (buy caps, impact limits, verified coins).\n\nOnly open chart market if you've tried practice mode or already stacked once.\n\nContinue?",
    );
    if (ok) {
      unlockChartMarket();
      onUnlock?.();
      onModeChange("chart");
    }
  };

  return (
    <div className={cn("space-y-2", className)}>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
        Market lane
      </p>
      <div className="grid grid-cols-2 gap-2 rounded-lg border border-zinc-800/50 p-1">
        <button
          type="button"
          onClick={() => onModeChange("hoard")}
          className={cn(
            "inline-flex items-center justify-center gap-1.5 rounded-md py-2.5 text-xs font-medium transition",
            mode === "hoard"
              ? "bg-zinc-800/60 text-zinc-200"
              : "text-zinc-500 hover:text-zinc-300",
          )}
        >
          <Layers className="h-3.5 w-3.5" />
          Stack
        </button>
        <button
          type="button"
          onClick={tryChart}
          className={cn(
            "inline-flex items-center justify-center gap-1.5 rounded-md py-2.5 text-xs font-medium transition",
            mode === "chart"
              ? "bg-amber-500/15 text-amber-200"
              : "text-zinc-500 hover:text-zinc-300",
          )}
        >
          {chartUnlocked ? (
            <LineChart className="h-3.5 w-3.5" />
          ) : (
            <Lock className="h-3.5 w-3.5" />
          )}
          Chart
        </button>
      </div>
      <p className="text-[11px] leading-relaxed text-zinc-500">
        {MARKET_MODE_COPY[mode].detail}
      </p>
      {showPracticeHint && !chartUnlocked && (
        <p className="text-[11px] text-zinc-600">
          New?{" "}
          <Link href="/demo" className="text-sky-300 hover:underline">
            Practice mode
          </Link>{" "}
          or stack once unlocks chart market.
        </p>
      )}
    </div>
  );
}

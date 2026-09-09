"use client";

import Link from "next/link";
import { Layers, LineChart, Shield } from "lucide-react";
import { MARKET_MODE_COPY } from "@/lib/experience/market-modes";
import { cn } from "@/lib/utils";

interface MarketModeBannerProps {
  mode: "hoard" | "chart";
  compact?: boolean;
  className?: string;
  /** When false, badge reads as trader-facing instead of fan-safe. */
  fanAudience?: boolean;
}

export function MarketModeBanner({
  mode,
  compact = false,
  className,
  fanAudience = true,
}: MarketModeBannerProps) {
  const copy = MARKET_MODE_COPY[mode];
  const Icon = mode === "hoard" ? Layers : LineChart;

  return (
    <div
      className={cn(
        "rounded-xl border p-4",
        mode === "hoard"
          ? "border-zinc-600/40 bg-zinc-800/40"
          : "border-amber-500/25 bg-amber-500/5",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <div
          className={cn(
            "rounded-lg p-2",
            mode === "hoard" ? "bg-zinc-800/60 text-zinc-300" : "bg-amber-500/15 text-amber-300",
          )}
        >
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-zinc-100">{copy.title}</h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-zinc-800/80 px-2 py-0.5 text-[10px] uppercase tracking-wide text-zinc-400">
              <Shield className="h-3 w-3" />
              {fanAudience ? "Fan-safe" : "Two lanes"}
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-400">{copy.subtitle}</p>
          {!compact && (
            <p className="mt-2 text-xs leading-relaxed text-zinc-500">{copy.detail}</p>
          )}
          {mode === "hoard" && !compact && (
            <Link
              href="/settings#dictionary"
              className="mt-2 inline-flex text-[11px] text-zinc-300/90 hover:underline"
            >
              Why two markets? →
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

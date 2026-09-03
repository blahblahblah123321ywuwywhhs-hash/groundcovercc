"use client";

import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import type { MarketMode } from "@/lib/experience/market-modes";
import { cn } from "@/lib/utils";

interface FanChartSafetyFrameProps {
  mode: MarketMode;
  symbol: string;
  children: ReactNode;
  className?: string;
}

export function FanChartSafetyFrame({
  mode,
  symbol,
  children,
  className,
}: FanChartSafetyFrameProps) {
  return (
    <div className={cn("space-y-3", className)}>
      <div
        className={cn(
          "rounded-lg border px-3 py-2.5 text-xs leading-relaxed",
          mode === "chart"
            ? "border-amber-500/25 bg-amber-500/5 text-amber-100/90"
            : "border-zinc-700/50 bg-zinc-900/40 text-zinc-400",
        )}
      >
        <div className="flex items-start gap-2">
          <AlertTriangle
            className={cn(
              "mt-0.5 h-3.5 w-3.5 shrink-0",
              mode === "chart" ? "text-amber-400" : "text-zinc-500",
            )}
          />
          <p>
            {mode === "chart" ? (
              <>
                <strong className="font-medium text-amber-100">Chart market</strong> — degens and
                traders move {symbol} fast here. Fan buy caps and impact limits still apply below.
              </>
            ) : (
              <>
                Preview only in stack market — prices move all day. Stack below first; chart trading
                unlocks when you&apos;re ready.
              </>
            )}
          </p>
        </div>
      </div>
      {children}
    </div>
  );
}

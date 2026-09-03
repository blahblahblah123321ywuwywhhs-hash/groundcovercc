"use client";

import Link from "next/link";
import { Droplets } from "lucide-react";
import { formatUsd } from "@/lib/format";
import {
  buildLiquidityHealthReport,
  LIQUIDITY_HEALTH_COLORS,
} from "@/lib/token/liquidity-health";
import { useExperience } from "@/lib/experience/useExperience";
import { cn } from "@/lib/utils";

interface LiquidityHealthPanelProps {
  liquidityUsd: number;
  marketCapUsd: number;
  compact?: boolean;
  className?: string;
}

export function LiquidityHealthPanel({
  liquidityUsd,
  marketCapUsd,
  compact = false,
  className,
}: LiquidityHealthPanelProps) {
  const { isFanSimple } = useExperience();
  const report = buildLiquidityHealthReport({ liquidityUsd, marketCapUsd });
  const colors = LIQUIDITY_HEALTH_COLORS[report.level];

  return (
    <div
      className={cn(
        "rounded-xl border p-4",
        colors.border,
        colors.bg,
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <div className={cn("rounded-lg p-2", colors.bg)}>
          <Droplets className={cn("h-4 w-4", colors.text)} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-zinc-100">Liquidity health</h3>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                colors.bg,
                colors.text,
              )}
            >
              {report.headline}
            </span>
          </div>

          {!compact && (
            <p className="mt-2 text-xs leading-relaxed text-zinc-400">{report.detail}</p>
          )}

          <div className="mt-3 space-y-2">
            <div className="h-2 overflow-hidden rounded-full bg-zinc-800/80">
              <div
                className={cn("h-full rounded-full transition-all", colors.bar)}
                style={{ width: `${report.meterPercent}%` }}
              />
            </div>
            <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-[11px] text-zinc-500">
              <span>
                Pool: <span className="font-mono text-zinc-300">{formatUsd(report.liquidityUsd, true)}</span>
              </span>
              <span>
                MC: <span className="font-mono text-zinc-300">{formatUsd(report.marketCapUsd, true)}</span>
              </span>
              <span>
                Depth:{" "}
                <span className="font-mono text-zinc-300">
                  {report.liquidityToMcPct.toFixed(2)}% of MC
                </span>
              </span>
            </div>
          </div>

          {report.fanTradeBlocked && isFanSimple && (
            <p className="mt-3 text-xs text-rose-200/90">
              Fan stacks are blocked until pool depth improves — this protects you from degen-sized
              price moves, not a scam.
            </p>
          )}

          {isFanSimple && !compact && (
            <Link
              href="/settings#dictionary"
              className="mt-2 inline-flex text-[11px] text-violet-300/90 hover:underline"
            >
              What is liquidity vs market cap? →
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

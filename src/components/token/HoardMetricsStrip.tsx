"use client";

import type { TokenAnalytics } from "@/lib/token/analytics";
import { buildLiquidityHealthReport } from "@/lib/token/liquidity-health";
import { useExperience } from "@/lib/experience/useExperience";
import { cn } from "@/lib/utils";

interface HoardMetricsStripProps {
  analytics: TokenAnalytics;
  liquidityUsd: number;
  marketCapUsd: number;
  className?: string;
}

export function HoardMetricsStrip({
  analytics,
  liquidityUsd,
  marketCapUsd,
  className,
}: HoardMetricsStripProps) {
  const { isFanSimple } = useExperience();
  const health = buildLiquidityHealthReport({ liquidityUsd, marketCapUsd });

  if (!isFanSimple) return null;

  const metrics = [
    { label: "Holders", value: analytics.simplified.holders },
    { label: "Top 10 hold", value: analytics.simplified.topHolderConcentration },
    { label: "Pool depth", value: `${health.liquidityToMcPct.toFixed(1)}% of MC` },
  ];

  return (
    <div
      className={cn(
        "rounded-xl border border-purple-900/25 bg-[#0a0a0f] px-4 py-3",
        className,
      )}
    >
      <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
        Stack snapshot
      </p>
      <div className="mt-2 grid grid-cols-3 gap-3">
        {metrics.map(({ label, value }) => (
          <div key={label}>
            <p className="text-[10px] text-zinc-600">{label}</p>
            <p className="mt-0.5 font-mono text-xs text-zinc-200">{value}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-zinc-500">
        Fans stack wide; degens trade the chart. High top-10 % or thin pool depth means price can
        jump faster — not necessarily a scam.
      </p>
    </div>
  );
}

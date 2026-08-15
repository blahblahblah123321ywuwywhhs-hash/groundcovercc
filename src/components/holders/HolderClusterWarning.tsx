"use client";

import { AlertTriangle, ShieldAlert } from "lucide-react";
import type { HolderClusterReport } from "@/lib/holders/cluster-analysis";
import { cn } from "@/lib/utils";

interface HolderClusterWarningProps {
  report: HolderClusterReport | null;
  className?: string;
}

const styles = {
  none: {
    border: "border-emerald-500/20",
    bg: "bg-emerald-500/5",
    icon: ShieldAlert,
    iconClass: "text-emerald-300",
    titleClass: "text-emerald-100",
  },
  caution: {
    border: "border-amber-500/30",
    bg: "bg-amber-500/5",
    icon: AlertTriangle,
    iconClass: "text-amber-300",
    titleClass: "text-amber-100",
  },
  warning: {
    border: "border-rose-500/30",
    bg: "bg-rose-500/5",
    icon: AlertTriangle,
    iconClass: "text-rose-300",
    titleClass: "text-rose-100",
  },
} as const;

export function HolderClusterWarning({ report, className }: HolderClusterWarningProps) {
  if (!report) return null;

  const tone = styles[report.severity];
  const Icon = tone.icon;

  if (report.severity === "none") {
    return null;
  }

  return (
    <div className={cn("rounded-xl border p-4", tone.border, tone.bg, className)}>
      <div className="flex items-start gap-3">
        <div className={cn("rounded-lg bg-zinc-900/60 p-2", tone.iconClass)}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className={cn("text-sm font-semibold", tone.titleClass)}>{report.headline}</h3>
            <span className="rounded-full bg-zinc-900/80 px-2 py-0.5 text-[10px] uppercase tracking-wide text-zinc-400">
              Holder check
            </span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">{report.detail}</p>
          {report.clusters.length > 0 && (
            <ul className="mt-3 space-y-1.5 text-xs text-zinc-500">
              {report.clusters.slice(0, 2).map((cluster) => (
                <li key={cluster.funderWallet}>
                  {cluster.walletCount} wallets · ~{cluster.combinedPercent.toFixed(1)}% supply · funder{" "}
                  {cluster.funderShort}
                  {cluster.similarHoldings ? " · similar bag sizes" : ""}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-[11px] leading-relaxed text-zinc-600">
            Heuristic only — shared funders can be exchanges or friends. Use Bubblemaps for deeper
            cluster maps on desktop.
          </p>
        </div>
      </div>
    </div>
  );
}

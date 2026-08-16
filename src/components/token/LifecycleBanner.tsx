"use client";

import Link from "next/link";
import { Archive, Hourglass, Landmark, Sparkles } from "lucide-react";
import { GENESIS_SUNSET } from "@/lib/launch/graduation";
import { getLifecycleLabel, resolveLifecycleStatus } from "@/lib/launch/lifecycle";
import type { RegisteredLaunch } from "@/lib/launch/types";
import { cn } from "@/lib/utils";

interface LifecycleBannerProps {
  launch: RegisteredLaunch;
  successorSymbol?: string | null;
}

export function LifecycleBanner({ launch, successorSymbol }: LifecycleBannerProps) {
  const status = resolveLifecycleStatus(launch);
  const label = getLifecycleLabel(launch);

  if (status === "live" && !launch.graduatedAt) return null;

  const styles =
    status === "genesis_antique"
      ? "border-amber-500/30 bg-amber-500/5 text-amber-100"
      : status === "archived"
        ? "border-zinc-700 bg-zinc-900/40 text-zinc-300"
        : status === "sunset_notice" || status === "sunset_closing"
          ? "border-violet-500/30 bg-violet-500/5 text-violet-100"
          : "border-emerald-500/20 bg-emerald-500/5 text-emerald-100";

  const Icon =
    status === "genesis_antique"
      ? Landmark
      : status === "archived"
        ? Archive
        : status === "sunset_notice" || status === "sunset_closing"
          ? Hourglass
          : Sparkles;

  return (
    <div className={cn("rounded-xl border p-4", styles)}>
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 h-5 w-5 shrink-0 opacity-80" />
        <div className="space-y-2 text-sm">
          <p className="font-medium">{label}</p>
          {status === "genesis_antique" && (
            <p className="text-xs opacity-80">
              Chart sealed at ${launch.frozenChartPriceUsd?.toFixed(6) ?? "—"}. Trade in the antique
              lane below — not on the live Jupiter market.
            </p>
          )}
          {status === "archived" && (
            <p className="text-xs opacity-80">
              This launch was retired. Holders keep on-chain balances, but GroundCover no longer
              promotes it on discover. The artist can launch a fresh coin.
            </p>
          )}
          {status === "sunset_notice" && (
            <p className="text-xs opacity-80">
              Genesis is winding down ({GENESIS_SUNSET.noticeDays}-day notice). Buys still open;
              then a {GENESIS_SUNSET.closingWindowDays}-day sell-only window before the chart
              freezes.
              {successorSymbol ? (
                <>
                  {" "}
                  Era II live coin: <span className="font-medium">{successorSymbol}</span>.
                </>
              ) : null}
            </p>
          )}
          {status === "sunset_closing" && (
            <p className="text-xs opacity-80">
              Final closing window — sells only. Chart freezes to Genesis antique soon.
            </p>
          )}
          {launch.successorMint && status !== "genesis_antique" && (
            <Link
              href={`/token/${launch.successorMint}`}
              className="inline-block text-xs underline opacity-90"
            >
              View Era II coin
            </Link>
          )}
          {launch.predecessorMint && (
            <Link
              href={`/token/${launch.predecessorMint}`}
              className="inline-block text-xs underline opacity-90"
            >
              View Genesis coin
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

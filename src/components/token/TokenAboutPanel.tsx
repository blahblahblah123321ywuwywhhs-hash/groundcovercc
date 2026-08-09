"use client";

import { useMemo, useState } from "react";
import type { TokenAboutStats } from "@/lib/token/about-stats";
import { formatCompactNumber, formatUsd } from "@/lib/format";
import { cn, percentColor } from "@/lib/utils";

interface TokenAboutPanelProps {
  name: string;
  symbol: string;
  stats: TokenAboutStats;
}

export function TokenAboutPanel({ name, symbol, stats }: TokenAboutPanelProps) {
  const [activeWindow, setActiveWindow] = useState(stats.changes[1]?.label ?? "1H");

  const activeChange = useMemo(
    () => stats.changes.find((item) => item.label === activeWindow)?.value ?? 0,
    [activeWindow, stats.changes],
  );

  return (
    <section className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-zinc-100">
          About {symbol}
        </h2>
        {stats.subtitle && <p className="mt-1 text-sm text-zinc-500">{stats.subtitle}</p>}
      </div>

      <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stats.changes.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => setActiveWindow(item.label)}
            className={cn(
              "rounded-lg border px-3 py-2 text-left transition",
              activeWindow === item.label
                ? "border-violet-500/40 bg-violet-500/10"
                : "border-purple-900/25 bg-zinc-900/30 hover:border-violet-500/20",
            )}
          >
            <p className="text-[10px] uppercase tracking-wide text-zinc-500">{item.label}</p>
            <p className={`mt-1 text-sm font-semibold ${percentColor(item.value)}`}>
              {item.value >= 0 ? "+" : ""}
              {item.value.toFixed(2)}%
            </p>
          </button>
        ))}
      </div>

      <div className="mb-4 rounded-lg border border-purple-900/20 bg-zinc-900/20 px-3 py-2 text-xs text-zinc-500">
        Selected window ({activeWindow}):{" "}
        <span className={percentColor(activeChange)}>
          {activeChange >= 0 ? "+" : ""}
          {activeChange.toFixed(2)}%
        </span>
      </div>

      <div className="space-y-4">
        <RatioRow
          leftLabel={`${formatCompactNumber(stats.buys)} buys`}
          rightLabel={`${formatCompactNumber(stats.sells)} sells`}
          leftValue={stats.buys}
          rightValue={stats.sells}
          leftColor="bg-emerald-500"
          rightColor="bg-orange-500"
        />
        <RatioRow
          leftLabel={`${formatUsd(stats.buyVolumeUsd, true)} vol.`}
          rightLabel={`${formatUsd(stats.sellVolumeUsd, true)} vol.`}
          leftValue={stats.buyVolumeUsd}
          rightValue={stats.sellVolumeUsd}
          leftColor="bg-emerald-500"
          rightColor="bg-orange-500"
        />
        <RatioRow
          leftLabel={`${formatCompactNumber(stats.buyers)} buyers`}
          rightLabel={`${formatCompactNumber(stats.sellers)} sellers`}
          leftValue={stats.buyers}
          rightValue={stats.sellers}
          leftColor="bg-emerald-500"
          rightColor="bg-orange-500"
        />
      </div>

      <button
        type="button"
        className="mt-5 w-full rounded-lg border border-purple-900/30 bg-zinc-900/40 py-2.5 text-sm text-zinc-300 transition hover:border-violet-500/30 hover:text-zinc-100"
      >
        View more
      </button>
    </section>
  );
}

function RatioRow({
  leftLabel,
  rightLabel,
  leftValue,
  rightValue,
  leftColor,
  rightColor,
}: {
  leftLabel: string;
  rightLabel: string;
  leftValue: number;
  rightValue: number;
  leftColor: string;
  rightColor: string;
}) {
  const total = leftValue + rightValue;
  const leftPct = total > 0 ? (leftValue / total) * 100 : 50;

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="text-zinc-200">{leftLabel}</span>
        <span className="text-zinc-500">{rightLabel}</span>
      </div>
      <div className="flex h-2 overflow-hidden rounded-full bg-zinc-800">
        <div className={cn("h-full transition-all duration-700", leftColor)} style={{ width: `${leftPct}%` }} />
        <div className={cn("h-full transition-all duration-700", rightColor)} style={{ width: `${100 - leftPct}%` }} />
      </div>
    </div>
  );
}

"use client";

import { useMemo } from "react";
import {
  DEMO_HOLDERS,
  HOLDER_CATEGORY_COLORS,
  HOLDER_CATEGORY_LABELS,
  type DemoHolder,
} from "@/lib/demo/holders";
import { shortenAddress } from "@/lib/format";

interface HolderBubbleMapProps {
  holders?: DemoHolder[];
}

export function HolderBubbleMap({ holders = DEMO_HOLDERS }: HolderBubbleMapProps) {
  const sorted = useMemo(
    () => [...holders].sort((a, b) => b.percentOfSupply - a.percentOfSupply),
    [holders],
  );

  return (
    <div className="space-y-4">
      <p className="text-xs text-zinc-500">
        Bubble size = share of supply. Color = wallet type (whale, sniper, bundler, etc.).
      </p>

      <div className="relative min-h-[280px] rounded-xl border border-purple-900/20 bg-[#06060a] p-4">
        <div className="flex flex-wrap items-center justify-center gap-3">
          {sorted.map((holder) => {
            const size = Math.max(44, Math.sqrt(holder.percentOfSupply) * 36);
            return (
              <button
                key={holder.address}
                type="button"
                title={`${holder.displayName} · ${holder.percentOfSupply.toFixed(1)}% · ${HOLDER_CATEGORY_LABELS[holder.category]}`}
                className="group relative flex shrink-0 flex-col items-center justify-center rounded-full border border-white/10 text-center transition hover:scale-105 hover:border-white/25"
                style={{
                  width: size,
                  height: size,
                  backgroundColor: `${HOLDER_CATEGORY_COLORS[holder.category]}33`,
                  boxShadow: `0 0 0 1px ${HOLDER_CATEGORY_COLORS[holder.category]}55 inset`,
                }}
              >
                <span
                  className="text-[10px] font-semibold leading-none"
                  style={{ color: HOLDER_CATEGORY_COLORS[holder.category] }}
                >
                  {holder.percentOfSupply.toFixed(1)}%
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {Object.entries(HOLDER_CATEGORY_LABELS).map(([key, label]) => (
          <span
            key={key}
            className="inline-flex items-center gap-1.5 rounded-full border border-purple-900/30 px-2.5 py-1 text-[10px] text-zinc-400"
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: HOLDER_CATEGORY_COLORS[key as DemoHolder["category"]] }}
            />
            {label}
          </span>
        ))}
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {sorted.slice(0, 6).map((holder) => (
          <div
            key={holder.address}
            className="flex items-center justify-between rounded-lg border border-purple-900/20 bg-zinc-900/30 px-3 py-2 text-xs"
          >
            <div>
              <p className="font-medium text-zinc-200">{holder.displayName}</p>
              <p className="text-zinc-600">{shortenAddress(holder.address, 4)}</p>
            </div>
            <div className="text-right">
              <p style={{ color: HOLDER_CATEGORY_COLORS[holder.category] }}>
                {HOLDER_CATEGORY_LABELS[holder.category]}
              </p>
              <p className="text-zinc-400">{holder.percentOfSupply.toFixed(1)}%</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import type { HoardedCoinEntry } from "@/lib/demo/types";
import { formatCompactNumber, formatUsd } from "@/lib/format";
import { cn } from "@/lib/utils";

interface HolderRow {
  address: string;
  label: string;
  percent: number;
  balance: number;
}

interface HoardStackLeaderboardProps {
  mint: string;
  symbol: string;
  className?: string;
}

export function HoardStackLeaderboard({
  mint,
  symbol,
  className,
}: HoardStackLeaderboardProps) {
  const [holders, setHolders] = useState<HolderRow[]>([]);
  const [hoardedCoins, setHoardedCoins] = useState<HoardedCoinEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [holdersRes, hoardedRes] = await Promise.all([
        fetch(`/api/token/${encodeURIComponent(mint)}/holders`),
        fetch("/api/leaderboard?mode=hoarded&limit=8"),
      ]);

      if (holdersRes.ok) {
        const json = (await holdersRes.json()) as { holders?: HolderRow[] };
        setHolders(
          (json.holders ?? [])
            .slice()
            .sort((a, b) => b.percent - a.percent)
            .slice(0, 8),
        );
      }

      if (hoardedRes.ok) {
        const json = (await hoardedRes.json()) as { entries?: HoardedCoinEntry[] };
        setHoardedCoins(json.entries ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [mint]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className={cn("rounded-xl border border-zinc-800/40 bg-[#181818]", className)}>
      <div className="border-b border-zinc-800/40 px-4 py-3">
        <h2 className="text-sm font-semibold text-zinc-100">Hoarding leaderboard</h2>
        <p className="mt-0.5 text-xs text-zinc-500">
          Who&apos;s stacking {symbol} · most hoarded coins platform-wide
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-10 text-zinc-500">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : (
        <div className="grid gap-0 lg:grid-cols-2">
          <section className="border-b border-zinc-800/40 lg:border-b-0 lg:border-r">
            <p className="px-4 pt-3 text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
              Top stackers · {symbol}
            </p>
            {holders.length === 0 ? (
              <p className="px-4 py-6 text-xs text-zinc-600">No holder data yet.</p>
            ) : (
              <ul className="divide-y divide-zinc-800/30">
                {holders.map((holder, index) => (
                  <li
                    key={holder.address}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-zinc-200">
                        <span className="mr-2 font-mono text-zinc-500">{index + 1}</span>
                        {holder.label}
                      </p>
                      <p className="truncate font-mono text-[10px] text-zinc-600">
                        {holder.address.slice(0, 4)}…{holder.address.slice(-4)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-mono text-xs text-zinc-200">
                        {holder.percent.toFixed(1)}%
                      </p>
                      <p className="font-mono text-[10px] text-zinc-600">
                        {formatCompactNumber(holder.balance)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <p className="px-4 pt-3 text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
              Most hoarded coins
            </p>
            {hoardedCoins.length === 0 ? (
              <p className="px-4 py-6 text-xs text-zinc-600">No hoard scores yet.</p>
            ) : (
              <ul className="divide-y divide-zinc-800/30">
                {hoardedCoins.map((entry) => {
                  const active = entry.mint === mint;
                  return (
                    <li key={entry.mint}>
                      <Link
                        href={`/token/${entry.poolAddress}`}
                        className={cn(
                          "flex items-center justify-between gap-3 px-4 py-2.5 text-sm transition hover:bg-zinc-900/40",
                          active && "bg-zinc-900/30",
                        )}
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-zinc-200">
                            <span className="mr-2 font-mono text-zinc-500">{entry.rank}</span>
                            {entry.symbol}
                            {active && (
                              <span className="ml-1.5 text-[10px] text-zinc-500">· this coin</span>
                            )}
                          </p>
                          <p className="truncate text-[10px] text-zinc-600">{entry.name}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-mono text-xs text-zinc-200">{entry.hoardScore}</p>
                          <p className="font-mono text-[10px] text-zinc-600">
                            top {entry.topHolderPct.toFixed(1)}% · {formatUsd(entry.marketCapUsd, true)}
                          </p>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw, Trophy } from "lucide-react";
import type { KolLeaderboardEntry } from "@/lib/demo/types";
import { formatUsd } from "@/lib/format";
import { cn, pnlColor } from "@/lib/utils";

export function LeaderboardView() {
  const [entries, setEntries] = useState<KolLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/leaderboard?mode=kol&limit=100");
      const json = (await response.json()) as {
        entries?: KolLeaderboardEntry[];
        error?: string;
      };
      if (!response.ok) throw new Error(json.error ?? "Failed to load leaderboard");

      setEntries(json.entries ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load leaderboard");
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  const top = entries[0];

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-zinc-100">Top 100 KOLs</h1>
          <p className="mt-1 max-w-xl text-sm text-zinc-500">
            Ranked by total profit, then wins. The trader making the most money with the
            strongest win record sits at #1.
          </p>
        </div>

        <button
          type="button"
          onClick={loadLeaderboard}
          className="inline-flex items-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2 text-sm text-zinc-300 transition hover:border-violet-500/40"
        >
          <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          Refresh
        </button>
      </div>

      {top && !loading && (
        <div className="rounded-xl border border-amber-500/25 bg-gradient-to-r from-amber-500/10 via-violet-500/5 to-transparent px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500/20 text-amber-300">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wide text-amber-300/80">#1 KOL</p>
              <p className="font-semibold text-zinc-100">
                {top.displayName}{" "}
                <span className="font-normal text-zinc-500">@{top.handle}</span>
              </p>
            </div>
            <div className="ml-auto flex flex-wrap gap-4 text-sm">
              <Stat label="Wins" value={String(top.wins)} />
              <Stat label="Win rate" value={`${(top.winRate * 100).toFixed(1)}%`} />
              <Stat
                label="Total PnL"
                value={formatUsd(top.totalPnlUsd, true)}
                className={pnlColor(top.totalPnlUsd)}
              />
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-1 items-center justify-center py-16 text-zinc-500">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-hidden rounded-xl border border-purple-900/25 bg-[#0a0a0f]">
          <div className="scrollbar-none h-full overflow-auto">
            <table className="min-w-full text-sm">
              <thead className="sticky top-0 z-10 border-b border-purple-900/25 bg-zinc-900/95 text-left text-xs text-zinc-500 backdrop-blur">
                <tr>
                  <th className="px-4 py-3 font-medium">#</th>
                  <th className="px-4 py-3 font-medium">KOL</th>
                  <th className="px-4 py-3 font-medium">Wins</th>
                  <th className="px-4 py-3 font-medium">Losses</th>
                  <th className="px-4 py-3 font-medium">Win rate</th>
                  <th className="px-4 py-3 font-medium">Total PnL</th>
                  <th className="px-4 py-3 font-medium">Volume</th>
                  <th className="px-4 py-3 font-medium">Best trade</th>
                  <th className="px-4 py-3 font-medium">Streak</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr
                    key={entry.id}
                    className={cn(
                      "border-b border-purple-900/10 last:border-b-0 hover:bg-zinc-900/40",
                      entry.rank === 1 && "bg-amber-500/[0.04]",
                      entry.rank === 2 && "bg-zinc-400/[0.04]",
                      entry.rank === 3 && "bg-orange-500/[0.04]",
                    )}
                  >
                    <td className="px-4 py-2.5 font-mono text-zinc-500">{entry.rank}</td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-zinc-100">{entry.displayName}</p>
                      <p className="text-xs text-zinc-500">@{entry.handle}</p>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-emerald-400">{entry.wins}</td>
                    <td className="px-4 py-2.5 font-mono text-rose-400">{entry.losses}</td>
                    <td className="px-4 py-2.5 font-mono text-zinc-300">
                      {(entry.winRate * 100).toFixed(1)}%
                    </td>
                    <td className={cn("px-4 py-2.5 font-mono font-medium", pnlColor(entry.totalPnlUsd))}>
                      {formatUsd(entry.totalPnlUsd, true)}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-zinc-400">
                      {formatUsd(entry.volumeUsd, true)}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-violet-300">
                      {formatUsd(entry.bestTradeUsd, true)}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-zinc-400">{entry.streak}W</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wide text-zinc-500">{label}</p>
      <p className={cn("font-mono font-semibold text-zinc-100", className)}>{value}</p>
    </div>
  );
}

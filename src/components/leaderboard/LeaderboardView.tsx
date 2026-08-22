"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, RefreshCw } from "lucide-react";
import type { HoardedCoinEntry, LeaderboardMode, TopHolderEntry } from "@/lib/demo/types";
import { formatCompactNumber, formatUsd, shortenAddress } from "@/lib/format";

export function LeaderboardView() {
  const [mode, setMode] = useState<LeaderboardMode>("hoarded");
  const [hoarded, setHoarded] = useState<HoardedCoinEntry[]>([]);
  const [holders, setHolders] = useState<TopHolderEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/leaderboard?mode=${mode}`);
      const json = (await response.json()) as {
        entries?: HoardedCoinEntry[] | TopHolderEntry[];
        error?: string;
      };
      if (!response.ok) throw new Error(json.error ?? "Failed to load leaderboard");

      if (mode === "holders") {
        setHolders((json.entries as TopHolderEntry[]) ?? []);
      } else {
        setHoarded((json.entries as HoardedCoinEntry[]) ?? []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load leaderboard");
    } finally {
      setLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-zinc-100">Leaderboard</h1>
          <p className="text-sm text-zinc-500">
            Preview rankings — live holder index coming soon. Stack Exchange opens after week 1.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={mode}
            onChange={(event) => setMode(event.target.value as LeaderboardMode)}
            className="rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2 text-sm text-zinc-200 outline-none"
          >
            <option value="hoarded">Most Hoarded Coins</option>
            <option value="holders">Top Holders ($)</option>
          </select>
          <button
            type="button"
            onClick={loadLeaderboard}
            className="inline-flex items-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2 text-sm text-zinc-300 transition hover:border-violet-500/40"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16 text-zinc-500">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : mode === "hoarded" ? (
        <HoardedTable entries={hoarded} />
      ) : (
        <HoldersTable entries={holders} />
      )}
    </div>
  );
}

function HoardedTable({ entries }: { entries: HoardedCoinEntry[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-purple-900/25 bg-[#0a0a0f]">
      <table className="min-w-full text-sm">
        <thead className="border-b border-purple-900/25 bg-zinc-900/40 text-left text-xs text-zinc-500">
          <tr>
            <th className="px-4 py-3">#</th>
            <th className="px-4 py-3">Coin</th>
            <th className="px-4 py-3">Top Holder %</th>
            <th className="px-4 py-3">Hoard Score</th>
            <th className="px-4 py-3">Market Cap</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.mint} className="border-b border-purple-900/15 last:border-b-0">
              <td className="px-4 py-3 text-zinc-500">{entry.rank}</td>
              <td className="px-4 py-3">
                <Link href={`/demo`} className="font-medium text-zinc-100 hover:text-violet-300">
                  {entry.name} (${entry.symbol})
                </Link>
                <p className="text-xs text-zinc-500">{shortenAddress(entry.topHolderAddress, 6)}</p>
              </td>
              <td className="px-4 py-3 text-zinc-200">{entry.topHolderPct.toFixed(1)}%</td>
              <td className="px-4 py-3 text-violet-300">{entry.hoardScore}</td>
              <td className="px-4 py-3 text-zinc-300">{formatUsd(entry.marketCapUsd, true)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function HoldersTable({ entries }: { entries: TopHolderEntry[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-purple-900/25 bg-[#0a0a0f]">
      <table className="min-w-full text-sm">
        <thead className="border-b border-purple-900/25 bg-zinc-900/40 text-left text-xs text-zinc-500">
          <tr>
            <th className="px-4 py-3">#</th>
            <th className="px-4 py-3">Holder</th>
            <th className="px-4 py-3">Token</th>
            <th className="px-4 py-3">Balance</th>
            <th className="px-4 py-3">Value</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={`${entry.address}-${entry.mint}`} className="border-b border-purple-900/15 last:border-b-0">
              <td className="px-4 py-3 text-zinc-500">{entry.rank}</td>
              <td className="px-4 py-3">
                <p className="font-medium text-zinc-100">{entry.displayName}</p>
                <p className="text-xs text-zinc-500">{shortenAddress(entry.address, 6)}</p>
              </td>
              <td className="px-4 py-3 text-zinc-200">${entry.symbol}</td>
              <td className="px-4 py-3 text-zinc-300">
                {formatCompactNumber(entry.balanceTokens)} ({entry.percentOfSupply.toFixed(1)}%)
              </td>
              <td className="px-4 py-3 font-medium text-emerald-300">
                {formatUsd(entry.valueUsd, true)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

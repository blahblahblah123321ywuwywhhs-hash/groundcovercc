"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Loader2, RefreshCw, Trophy } from "lucide-react";
import type {
  HoardedCoinEntry,
  KolLeaderboardEntry,
  LeaderboardMode,
  TopHolderEntry,
} from "@/lib/demo/types";
import { formatCompactNumber, formatUsd } from "@/lib/format";
import { cn, pnlColor } from "@/lib/utils";

const MODES: { id: LeaderboardMode; label: string; description: string }[] = [
  {
    id: "kol",
    label: "KOLs",
    description:
      "Ranked by realized Stack Exchange PnL, then wins. Early buyers appear once they have activity.",
  },
  {
    id: "hoarded",
    label: "Hoarded",
    description:
      "Coins with the most supply concentrated in holder wallets vs liquidity, from live holder RPC data.",
  },
  {
    id: "holders",
    label: "Top holders",
    description: "Largest individual positions across verified coins and demo, ranked by USD value.",
  },
];

export function LeaderboardView() {
  const [mode, setMode] = useState<LeaderboardMode>("kol");
  const [kolEntries, setKolEntries] = useState<KolLeaderboardEntry[]>([]);
  const [hoardedEntries, setHoardedEntries] = useState<HoardedCoinEntry[]>([]);
  const [holderEntries, setHolderEntries] = useState<TopHolderEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/leaderboard?mode=${mode}&limit=100`);
      const json = (await response.json()) as {
        entries?: KolLeaderboardEntry[] | HoardedCoinEntry[] | TopHolderEntry[];
        error?: string;
      };
      if (!response.ok) throw new Error(json.error ?? "Failed to load leaderboard");

      if (mode === "kol") {
        setKolEntries((json.entries as KolLeaderboardEntry[]) ?? []);
      } else if (mode === "hoarded") {
        setHoardedEntries((json.entries as HoardedCoinEntry[]) ?? []);
      } else {
        setHolderEntries((json.entries as TopHolderEntry[]) ?? []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load leaderboard");
      setKolEntries([]);
      setHoardedEntries([]);
      setHolderEntries([]);
    } finally {
      setLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    void loadLeaderboard();
  }, [loadLeaderboard]);

  const modeMeta = MODES.find((entry) => entry.id === mode)!;
  const topKol = kolEntries[0];
  const topHoarded = hoardedEntries[0];
  const topHolder = holderEntries[0];

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-zinc-100">Leaderboard</h1>
          <p className="mt-1 max-w-xl text-sm text-zinc-500">{modeMeta.description}</p>
        </div>

        <button
          type="button"
          onClick={() => void loadLeaderboard()}
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-800/50 bg-zinc-900/70 px-3 py-2 text-sm text-zinc-300 transition hover:border-zinc-600/50"
        >
          <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          Refresh
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {MODES.map((entry) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => setMode(entry.id)}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-sm transition",
              mode === entry.id
                ? "border-amber-500/40 bg-amber-500/10 text-amber-200"
                : "border-zinc-800/50 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700/50 hover:text-zinc-200",
            )}
          >
            {entry.label}
          </button>
        ))}
      </div>

      {mode === "kol" && topKol && !loading && (
        <HeroCard
          rankLabel="#1 KOL"
          title={
            <>
              {topKol.displayName}{" "}
              <span className="font-normal text-zinc-500">@{topKol.handle}</span>
            </>
          }
          stats={[
            { label: "Wins", value: String(topKol.wins) },
            { label: "Win rate", value: `${(topKol.winRate * 100).toFixed(1)}%` },
            {
              label: "Total PnL",
              value: formatUsd(topKol.totalPnlUsd, true),
              className: pnlColor(topKol.totalPnlUsd),
            },
          ]}
        />
      )}

      {mode === "hoarded" && topHoarded && !loading && (
        <HeroCard
          rankLabel="#1 hoarded"
          title={
            <Link href={`/token/${topHoarded.poolAddress}`} className="hover:text-amber-200">
              {topHoarded.symbol} · {topHoarded.name}
            </Link>
          }
          stats={[
            { label: "Hoard score", value: String(topHoarded.hoardScore) },
            { label: "Top holder", value: `${topHoarded.topHolderPct.toFixed(1)}%` },
            { label: "Market cap", value: formatUsd(topHoarded.marketCapUsd, true) },
          ]}
        />
      )}

      {mode === "holders" && topHolder && !loading && (
        <HeroCard
          rankLabel="#1 holder"
          title={topHolder.displayName}
          stats={[
            { label: "Coin", value: topHolder.symbol },
            { label: "Supply", value: `${topHolder.percentOfSupply.toFixed(1)}%` },
            { label: "Value", value: formatUsd(topHolder.valueUsd, true) },
          ]}
        />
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
        <div className="min-h-0 flex-1 overflow-hidden rounded-xl border border-zinc-800/40 bg-[#181818]">
          <div className="scrollbar-none h-full overflow-auto">
            {mode === "kol" && <KolTable entries={kolEntries} />}
            {mode === "hoarded" && <HoardedTable entries={hoardedEntries} />}
            {mode === "holders" && <HoldersTable entries={holderEntries} />}
          </div>
        </div>
      )}
    </div>
  );
}

function HeroCard({
  rankLabel,
  title,
  stats,
}: {
  rankLabel: string;
  title: ReactNode;
  stats: { label: string; value: string; className?: string }[];
}) {
  return (
    <div className="rounded-xl border border-zinc-800/40 bg-[#181818] px-4 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-800/50 bg-zinc-900/60 text-zinc-400">
          <Trophy className="h-5 w-5" />
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wide text-zinc-500">{rankLabel}</p>
          <p className="font-semibold text-zinc-100">{title}</p>
        </div>
        <div className="ml-auto flex flex-wrap gap-4 text-sm">
          {stats.map((stat) => (
            <Stat key={stat.label} {...stat} />
          ))}
        </div>
      </div>
    </div>
  );
}

function KolTable({ entries }: { entries: KolLeaderboardEntry[] }) {
  if (entries.length === 0) {
    return (
      <p className="px-4 py-10 text-center text-sm text-zinc-500">
        No trader activity yet. Stack Exchange fills and first buys will populate this board.
      </p>
    );
  }

  return (
    <table className="min-w-full text-sm">
      <thead className="sticky top-0 z-10 border-b border-zinc-800/40 bg-zinc-900/95 text-left text-xs text-zinc-500 backdrop-blur">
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
            className="border-b border-zinc-800/25 last:border-b-0 hover:bg-zinc-900/40"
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
            <td className="px-4 py-2.5 font-mono text-zinc-300">
              {formatUsd(entry.bestTradeUsd, true)}
            </td>
            <td className="px-4 py-2.5 font-mono text-zinc-400">{entry.streak}W</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function HoardedTable({ entries }: { entries: HoardedCoinEntry[] }) {
  if (entries.length === 0) {
    return (
      <p className="px-4 py-10 text-center text-sm text-zinc-500">
        No hoard scores yet. Verified coins with holder data will appear here.
      </p>
    );
  }

  return (
    <table className="min-w-full text-sm">
      <thead className="sticky top-0 z-10 border-b border-zinc-800/40 bg-zinc-900/95 text-left text-xs text-zinc-500 backdrop-blur">
        <tr>
          <th className="px-4 py-3 font-medium">#</th>
          <th className="px-4 py-3 font-medium">Coin</th>
          <th className="px-4 py-3 font-medium">Hoard score</th>
          <th className="px-4 py-3 font-medium">Top holder</th>
          <th className="px-4 py-3 font-medium">Market cap</th>
        </tr>
      </thead>
      <tbody>
        {entries.map((entry) => (
          <tr
            key={entry.mint}
            className="border-b border-zinc-800/25 last:border-b-0 hover:bg-zinc-900/40"
          >
            <td className="px-4 py-2.5 font-mono text-zinc-500">{entry.rank}</td>
            <td className="px-4 py-2.5">
              <Link
                href={`/token/${entry.poolAddress}`}
                className="font-medium text-zinc-100 hover:text-amber-200"
              >
                {entry.symbol}
              </Link>
              <p className="text-xs text-zinc-500">{entry.name}</p>
            </td>
            <td className="px-4 py-2.5 font-mono text-zinc-200">{entry.hoardScore}</td>
            <td className="px-4 py-2.5 font-mono text-zinc-400">
              {entry.topHolderPct.toFixed(1)}%
              <span className="ml-2 text-[10px] text-zinc-600">
                {entry.topHolderAddress.slice(0, 4)}…{entry.topHolderAddress.slice(-4)}
              </span>
            </td>
            <td className="px-4 py-2.5 font-mono text-zinc-400">
              {formatUsd(entry.marketCapUsd, true)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function HoldersTable({ entries }: { entries: TopHolderEntry[] }) {
  if (entries.length === 0) {
    return (
      <p className="px-4 py-10 text-center text-sm text-zinc-500">
        No holder positions yet. Live RPC holder data will populate this board.
      </p>
    );
  }

  return (
    <table className="min-w-full text-sm">
      <thead className="sticky top-0 z-10 border-b border-zinc-800/40 bg-zinc-900/95 text-left text-xs text-zinc-500 backdrop-blur">
        <tr>
          <th className="px-4 py-3 font-medium">#</th>
          <th className="px-4 py-3 font-medium">Holder</th>
          <th className="px-4 py-3 font-medium">Coin</th>
          <th className="px-4 py-3 font-medium">Balance</th>
          <th className="px-4 py-3 font-medium">Supply %</th>
          <th className="px-4 py-3 font-medium">Value</th>
        </tr>
      </thead>
      <tbody>
        {entries.map((entry) => (
          <tr
            key={`${entry.mint}-${entry.address}`}
            className="border-b border-zinc-800/25 last:border-b-0 hover:bg-zinc-900/40"
          >
            <td className="px-4 py-2.5 font-mono text-zinc-500">{entry.rank}</td>
            <td className="px-4 py-2.5">
              <p className="font-medium text-zinc-100">{entry.displayName}</p>
              <p className="font-mono text-[10px] text-zinc-600">
                {entry.address.slice(0, 4)}…{entry.address.slice(-4)}
              </p>
            </td>
            <td className="px-4 py-2.5">
              <Link
                href={`/token/${entry.poolAddress}`}
                className="font-medium text-zinc-200 hover:text-amber-200"
              >
                {entry.symbol}
              </Link>
              <p className="text-xs text-zinc-500">{entry.tokenName}</p>
            </td>
            <td className="px-4 py-2.5 font-mono text-zinc-400">
              {formatCompactNumber(entry.balanceTokens)}
            </td>
            <td className="px-4 py-2.5 font-mono text-zinc-300">
              {entry.percentOfSupply.toFixed(1)}%
            </td>
            <td className="px-4 py-2.5 font-mono text-zinc-300">
              {formatUsd(entry.valueUsd, true)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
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

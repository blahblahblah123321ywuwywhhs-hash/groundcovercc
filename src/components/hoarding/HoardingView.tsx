"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Layers, Loader2, RefreshCw, Trophy } from "lucide-react";
import type { HoardedCoinEntry, TopHolderEntry } from "@/lib/demo/types";
import { formatCompactNumber, formatUsd } from "@/lib/format";
import { cn } from "@/lib/utils";

type HoardingTab = "hoarded" | "holders";

const TABS: { id: HoardingTab; label: string; description: string }[] = [
  {
    id: "hoarded",
    label: "Most hoarded coins",
    description:
      "Verified coins ranked by hoard score — supply concentrated in wallets vs liquidity.",
  },
  {
    id: "holders",
    label: "Top stackers",
    description: "Largest individual positions across the platform, ranked by USD value.",
  },
];

export function HoardingView() {
  const [tab, setTab] = useState<HoardingTab>("hoarded");
  const [hoardedEntries, setHoardedEntries] = useState<HoardedCoinEntry[]>([]);
  const [holderEntries, setHolderEntries] = useState<TopHolderEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/leaderboard?mode=${tab}&limit=100`);
      const json = (await response.json()) as {
        entries?: HoardedCoinEntry[] | TopHolderEntry[];
        error?: string;
      };
      if (!response.ok) throw new Error(json.error ?? "Failed to load hoarding board");

      if (tab === "hoarded") {
        setHoardedEntries((json.entries as HoardedCoinEntry[]) ?? []);
      } else {
        setHolderEntries((json.entries as TopHolderEntry[]) ?? []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load hoarding board");
      setHoardedEntries([]);
      setHolderEntries([]);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    void load();
  }, [load]);

  const tabMeta = TABS.find((entry) => entry.id === tab)!;
  const topHoarded = hoardedEntries[0];
  const topHolder = holderEntries[0];

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-zinc-100">Hoarding</h1>
          <p className="mt-1 max-w-xl text-sm text-zinc-500">{tabMeta.description}</p>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-800/50 bg-zinc-900/70 px-3 py-2 text-sm text-zinc-300 transition hover:border-zinc-600/50"
        >
          <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          Refresh
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => setTab(entry.id)}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-sm transition",
              tab === entry.id
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                : "border-zinc-800/50 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700/50 hover:text-zinc-200",
            )}
          >
            {entry.label}
          </button>
        ))}
        <Link
          href="/leaderboard"
          className="ml-auto self-center text-xs text-zinc-500 hover:text-zinc-300"
        >
          KOL leaderboard →
        </Link>
      </div>

      {tab === "hoarded" && topHoarded && !loading && (
        <HeroCard
          rankLabel="#1 hoarded"
          title={
            <Link href={`/token/${topHoarded.poolAddress}?lane=stack`} className="hover:text-emerald-200">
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

      {tab === "holders" && topHolder && !loading && (
        <HeroCard
          rankLabel="#1 stacker"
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
            {tab === "hoarded" ? (
              <HoardedTable entries={hoardedEntries} />
            ) : (
              <HoldersTable entries={holderEntries} />
            )}
          </div>
        </div>
      )}

      <p className="text-xs text-zinc-600">
        Open any coin and switch to{" "}
        <span className="inline-flex items-center gap-1 text-zinc-500">
          <Layers className="h-3 w-3" />
          Stack
        </span>{" "}
        market to stack with the hoarding leaderboard on that page.
      </p>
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
  stats: { label: string; value: string }[];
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
            <div key={stat.label}>
              <p className="text-[10px] uppercase tracking-wide text-zinc-500">{stat.label}</p>
              <p className="font-mono font-semibold text-zinc-100">{stat.value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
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
                href={`/token/${entry.poolAddress}?lane=stack`}
                className="font-medium text-zinc-100 hover:text-emerald-200"
              >
                {entry.symbol}
              </Link>
              <p className="text-xs text-zinc-500">{entry.name}</p>
            </td>
            <td className="px-4 py-2.5 font-mono text-zinc-200">{entry.hoardScore}</td>
            <td className="px-4 py-2.5 font-mono text-zinc-400">
              {entry.topHolderPct.toFixed(1)}%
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
        No holder positions yet. Live holder data will populate this board.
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
                href={`/token/${entry.poolAddress}?lane=stack`}
                className="font-medium text-zinc-200 hover:text-emerald-200"
              >
                {entry.symbol}
              </Link>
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

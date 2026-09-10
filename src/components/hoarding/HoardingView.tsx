"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Layers, Loader2, RefreshCw } from "lucide-react";
import { TokenChartPanel } from "@/components/charts/TokenChartPanel";
import { StackExchangePanel } from "@/components/token/StackExchangePanel";
import type { HoardedCoinEntry, TopHolderEntry } from "@/lib/demo/types";
import { formatCompactNumber, formatUsd } from "@/lib/format";
import { cn } from "@/lib/utils";

type HoardingTab = "hoarded" | "holders";

interface SelectedCoin {
  mint: string;
  poolAddress: string;
  symbol: string;
  name: string;
}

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

function toSelectedFromHoarded(entry: HoardedCoinEntry): SelectedCoin {
  return {
    mint: entry.mint,
    poolAddress: entry.poolAddress,
    symbol: entry.symbol,
    name: entry.name,
  };
}

function toSelectedFromHolder(entry: TopHolderEntry): SelectedCoin {
  return {
    mint: entry.mint,
    poolAddress: entry.poolAddress,
    symbol: entry.symbol,
    name: entry.tokenName,
  };
}

export function HoardingView() {
  const [tab, setTab] = useState<HoardingTab>("hoarded");
  const [hoardedEntries, setHoardedEntries] = useState<HoardedCoinEntry[]>([]);
  const [holderEntries, setHolderEntries] = useState<TopHolderEntry[]>([]);
  const [selected, setSelected] = useState<SelectedCoin | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [hoardedRes, holdersRes] = await Promise.all([
        fetch("/api/leaderboard?mode=hoarded&limit=100"),
        fetch("/api/leaderboard?mode=holders&limit=100"),
      ]);

      const hoardedJson = (await hoardedRes.json()) as {
        entries?: HoardedCoinEntry[];
        error?: string;
      };
      const holdersJson = (await holdersRes.json()) as {
        entries?: TopHolderEntry[];
        error?: string;
      };

      if (!hoardedRes.ok) throw new Error(hoardedJson.error ?? "Failed to load hoarding board");
      if (!holdersRes.ok) throw new Error(holdersJson.error ?? "Failed to load stackers");

      const hoarded = hoardedJson.entries ?? [];
      const holders = holdersJson.entries ?? [];
      setHoardedEntries(hoarded);
      setHolderEntries(holders);

      setSelected((current) => {
        if (current) {
          const stillHoarded = hoarded.find((entry) => entry.mint === current.mint);
          if (stillHoarded) return toSelectedFromHoarded(stillHoarded);
          const stillHolder = holders.find((entry) => entry.mint === current.mint);
          if (stillHolder) return toSelectedFromHolder(stillHolder);
        }
        if (hoarded[0]) return toSelectedFromHoarded(hoarded[0]);
        if (holders[0]) return toSelectedFromHolder(holders[0]);
        return null;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load hoarding board");
      setHoardedEntries([]);
      setHolderEntries([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const tabMeta = TABS.find((entry) => entry.id === tab)!;

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <div className="flex shrink-0 flex-wrap items-start justify-between gap-3">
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

      <div className="flex shrink-0 flex-wrap gap-2">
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

      {error && (
        <div className="shrink-0 rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {selected && (
        <section className="shrink-0 overflow-hidden rounded-xl border border-zinc-800/40 bg-[#181818]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/40 px-4 py-2.5">
            <div>
              <p className="text-[10px] uppercase tracking-wide text-zinc-500">Selected coin</p>
              <p className="font-semibold text-zinc-100">
                {selected.symbol}{" "}
                <span className="font-normal text-zinc-500">· {selected.name}</span>
              </p>
            </div>
            <Link
              href={`/token/${selected.poolAddress}?lane=stack`}
              className="text-xs text-emerald-400/90 hover:text-emerald-300"
            >
              Open stack market →
            </Link>
          </div>
          <div className="h-[min(22rem,42vh)] min-h-[240px]">
            <TokenChartPanel
              poolAddress={selected.poolAddress}
              initialData={[]}
              mint={selected.mint}
              symbol={selected.symbol}
              terminal
            />
          </div>
        </section>
      )}

      {loading ? (
        <div className="flex flex-1 items-center justify-center py-16 text-zinc-500">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)] lg:items-start">
          <div className="flex min-h-[280px] flex-col overflow-hidden rounded-xl border border-zinc-800/40 bg-[#181818] lg:min-h-0 lg:flex-1">
            <div className="scrollbar-none min-h-0 flex-1 overflow-auto">
              {tab === "hoarded" ? (
                <HoardedTable
                  entries={hoardedEntries}
                  selectedMint={selected?.mint ?? null}
                  onSelect={(entry) => setSelected(toSelectedFromHoarded(entry))}
                />
              ) : (
                <HoldersTable
                  entries={holderEntries}
                  selectedMint={selected?.mint ?? null}
                  onSelect={(entry) => setSelected(toSelectedFromHolder(entry))}
                />
              )}
            </div>
          </div>

          <aside className="flex flex-col gap-3 lg:sticky lg:top-4">
            <div className="rounded-xl border border-zinc-800/40 bg-[#181818] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
                Open stack orders
              </p>
              <p className="mt-0.5 text-xs text-zinc-600">
                Resale listings on Stack Exchange for {selected?.symbol ?? "this coin"}.
              </p>
            </div>
            {selected ? (
              <StackExchangePanel
                key={selected.mint}
                mint={selected.mint}
                symbol={selected.symbol}
                compact
              />
            ) : (
              <div className="rounded-xl border border-zinc-800/40 bg-[#181818] p-6 text-center text-sm text-zinc-500">
                Select a coin to view open orders.
              </div>
            )}
          </aside>
        </div>
      )}

      <p className="shrink-0 text-xs text-zinc-600">
        Click a row to switch the chart and order book. Stack on any coin via{" "}
        <span className="inline-flex items-center gap-1 text-zinc-500">
          <Layers className="h-3 w-3" />
          Stack
        </span>{" "}
        market on its token page.
      </p>
    </div>
  );
}

function HoardedTable({
  entries,
  selectedMint,
  onSelect,
}: {
  entries: HoardedCoinEntry[];
  selectedMint: string | null;
  onSelect: (entry: HoardedCoinEntry) => void;
}) {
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
        {entries.map((entry) => {
          const active = entry.mint === selectedMint;
          return (
            <tr
              key={entry.mint}
              onClick={() => onSelect(entry)}
              className={cn(
                "cursor-pointer border-b border-zinc-800/25 last:border-b-0 hover:bg-zinc-900/40",
                active && "bg-emerald-500/5",
              )}
            >
              <td className="px-4 py-2.5 font-mono text-zinc-500">{entry.rank}</td>
              <td className="px-4 py-2.5">
                <p className={cn("font-medium", active ? "text-emerald-200" : "text-zinc-100")}>
                  {entry.symbol}
                </p>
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
          );
        })}
      </tbody>
    </table>
  );
}

function HoldersTable({
  entries,
  selectedMint,
  onSelect,
}: {
  entries: TopHolderEntry[];
  selectedMint: string | null;
  onSelect: (entry: TopHolderEntry) => void;
}) {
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
        {entries.map((entry) => {
          const active = entry.mint === selectedMint;
          return (
            <tr
              key={`${entry.mint}-${entry.address}`}
              onClick={() => onSelect(entry)}
              className={cn(
                "cursor-pointer border-b border-zinc-800/25 last:border-b-0 hover:bg-zinc-900/40",
                active && "bg-emerald-500/5",
              )}
            >
              <td className="px-4 py-2.5 font-mono text-zinc-500">{entry.rank}</td>
              <td className="px-4 py-2.5">
                <p className="font-medium text-zinc-100">{entry.displayName}</p>
                <p className="font-mono text-[10px] text-zinc-600">
                  {entry.address.slice(0, 4)}…{entry.address.slice(-4)}
                </p>
              </td>
              <td className="px-4 py-2.5">
                <p className={cn("font-medium", active ? "text-emerald-200" : "text-zinc-200")}>
                  {entry.symbol}
                </p>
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
          );
        })}
      </tbody>
    </table>
  );
}

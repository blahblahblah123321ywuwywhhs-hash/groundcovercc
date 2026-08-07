"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, RefreshCw, TrendingDown, TrendingUp } from "lucide-react";
import { REFRESH_INTERVAL_MS } from "@/lib/constants";
import { DEMO_MINT } from "@/lib/demo/demo-coin";
import type { BigMoveEvent } from "@/lib/demo/types";
import { formatCompactNumber, formatUsd } from "@/lib/format";
import { cn, percentColor } from "@/lib/utils";

export function MoveFeedBoard() {
  const [moves, setMoves] = useState<BigMoveEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMoves = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/feed/moves");
      const json = (await response.json()) as { moves?: BigMoveEvent[]; error?: string };
      if (!response.ok) throw new Error(json.error ?? "Failed to load feed");
      setMoves(json.moves ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load feed");
      setMoves([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMoves();
    const interval = setInterval(loadMoves, REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [loadMoves]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-zinc-100">Big Moves</h1>
          <p className="text-sm text-zinc-500">
            Live news board for pumps, dumps, and whale activity.
          </p>
        </div>
        <button
          type="button"
          onClick={loadMoves}
          className="inline-flex items-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2 text-sm text-zinc-300 transition hover:border-violet-500/40"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {loading && moves.length === 0 ? (
        <div className="flex justify-center py-16 text-zinc-500">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : (
        <div className="grid gap-3">
          {moves.map((move) => (
            <MoveCard key={move.id} move={move} />
          ))}
        </div>
      )}
    </div>
  );
}

function MoveCard({ move }: { move: BigMoveEvent }) {
  const positive = move.changePct >= 0;
  const Icon = positive ? TrendingUp : TrendingDown;
  const href = move.mint === DEMO_MINT ? "/demo" : `/token/${move.poolAddress}`;

  return (
    <Link
      href={href}
      className={cn(
        "block rounded-xl border bg-[#0a0a0f] p-4 transition hover:border-violet-500/30",
        move.severity === "hot"
          ? "border-rose-500/25"
          : move.severity === "warm"
            ? "border-amber-500/20"
            : "border-purple-900/25",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-zinc-900 px-2 py-0.5 text-xs font-semibold text-violet-300">
              ${move.symbol}
            </span>
            <span className="text-xs uppercase tracking-wide text-zinc-500">
              {move.windowLabel}
            </span>
          </div>
          <p className="text-sm text-zinc-200">{move.headline}</p>
          <p className="text-xs text-zinc-500">
            {formatUsd(move.priceUsd)} · Vol {formatCompactNumber(move.volumeUsd)}
          </p>
        </div>

        <div className={cn("flex items-center gap-1 text-sm font-semibold", percentColor(move.changePct))}>
          <Icon className="h-4 w-4" />
          {positive ? "+" : ""}
          {move.changePct.toFixed(1)}%
        </div>
      </div>
    </Link>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Star, Trash2 } from "lucide-react";
import { loadWatchlist, removeFromWatchlist, WATCHLIST_EVENT, type WatchlistEntry } from "@/lib/watchlist/store";
import { formatUsd } from "@/lib/format";

export function WatchlistView() {
  const [entries, setEntries] = useState<WatchlistEntry[]>([]);

  useEffect(() => {
    const refresh = () => setEntries(loadWatchlist());
    refresh();
    window.addEventListener(WATCHLIST_EVENT, refresh);
    return () => window.removeEventListener(WATCHLIST_EVENT, refresh);
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-zinc-100">Watchlist</h1>
        <p className="text-sm text-zinc-500">Coins you are tracking before you buy.</p>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] px-4 py-10 text-center text-sm text-zinc-500">
          No watchlist coins yet. Star a token on its page or in search.
        </div>
      ) : (
        <div className="space-y-2">
          {entries.map((entry) => (
            <div
              key={entry.mint}
              className="flex items-center justify-between rounded-xl border border-purple-900/25 bg-[#0a0a0f] px-4 py-3"
            >
              <div>
                <Link href={`/token/${entry.poolAddress}`} className="font-semibold text-violet-300 hover:text-violet-200">
                  {entry.symbol}
                </Link>
                <p className="text-sm text-zinc-500">{entry.name}</p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/token/${entry.poolAddress}?lane=stack`}
                  className="rounded-lg bg-violet-500 px-3 py-1.5 text-xs font-semibold text-black hover:bg-violet-400"
                >
                  Trade
                </Link>
                <button
                  type="button"
                  onClick={() => removeFromWatchlist(entry.mint)}
                  className="rounded-lg border border-purple-900/30 p-2 text-zinc-500 hover:text-rose-300"
                  aria-label="Remove from watchlist"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

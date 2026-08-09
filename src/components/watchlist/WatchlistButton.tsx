"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { isWatchlisted, toggleWatchlist, WATCHLIST_EVENT } from "@/lib/watchlist/store";
import { cn } from "@/lib/utils";

interface WatchlistButtonProps {
  mint: string;
  symbol: string;
  name: string;
  poolAddress: string;
  imageUrl?: string;
  compact?: boolean;
}

export function WatchlistButton({
  mint,
  symbol,
  name,
  poolAddress,
  imageUrl,
  compact = false,
}: WatchlistButtonProps) {
  const [active, setActive] = useState(false);

  useEffect(() => {
    setActive(isWatchlisted(mint));
    const refresh = () => setActive(isWatchlisted(mint));
    window.addEventListener(WATCHLIST_EVENT, refresh);
    return () => window.removeEventListener(WATCHLIST_EVENT, refresh);
  }, [mint]);

  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        setActive(
          toggleWatchlist({
            mint,
            symbol,
            name,
            poolAddress,
            imageUrl,
          }),
        );
      }}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs transition",
        active
          ? "border-amber-500/40 bg-amber-500/10 text-amber-200"
          : "border-purple-900/30 text-zinc-400 hover:text-zinc-200",
        compact && "px-2 py-1.5",
      )}
      aria-label={active ? "Remove from watchlist" : "Add to watchlist"}
    >
      <Star className={cn("h-3.5 w-3.5", active && "fill-current")} />
      {!compact && (active ? "Watching" : "Watchlist")}
    </button>
  );
}

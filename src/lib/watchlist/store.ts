const STORAGE_KEY = "groundcover-watchlist";

export interface WatchlistEntry {
  mint: string;
  symbol: string;
  name: string;
  poolAddress: string;
  imageUrl?: string;
  addedAt: number;
}

export const WATCHLIST_EVENT = "groundcover:watchlist";

export function loadWatchlist(): WatchlistEntry[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as WatchlistEntry[];
  } catch {
    return [];
  }
}

export function saveWatchlist(entries: WatchlistEntry[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  window.dispatchEvent(new CustomEvent(WATCHLIST_EVENT));
}

export function isWatchlisted(mint: string): boolean {
  return loadWatchlist().some((entry) => entry.mint === mint);
}

export function toggleWatchlist(entry: Omit<WatchlistEntry, "addedAt">): boolean {
  const current = loadWatchlist();
  const index = current.findIndex((item) => item.mint === entry.mint);
  if (index >= 0) {
    current.splice(index, 1);
    saveWatchlist(current);
    return false;
  }
  saveWatchlist([{ ...entry, addedAt: Date.now() }, ...current]);
  return true;
}

export function removeFromWatchlist(mint: string): void {
  saveWatchlist(loadWatchlist().filter((entry) => entry.mint !== mint));
}

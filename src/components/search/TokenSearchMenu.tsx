"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  Copy,
  History,
  Music2,
  Search,
  Zap,
} from "lucide-react";
import {
  PRESET_TOKENS,
  sortTokens,
  type SearchSort,
  type SearchTab,
} from "@/lib/search/presets";
import {
  addSearchHistory,
  clearSearchHistory,
  getSearchHistory,
} from "@/lib/search/history";
import { WatchlistButton } from "@/components/watchlist/WatchlistButton";
import { formatCompactNumber, formatUsd, shortenAddress } from "@/lib/format";
import { artistRoutePath } from "@/lib/spotify/artist-id";
import type { SpotifyBrowseArtist } from "@/lib/spotify/browse";
import type { TokenRow } from "@/lib/types";
import { cn, percentColor } from "@/lib/utils";

type SearchEntity = "coins" | "artists";

const ENTITY_TABS: { id: SearchEntity; label: string }[] = [
  { id: "coins", label: "Coins" },
  { id: "artists", label: "Artists" },
];

const TABS: { id: SearchTab; label: string }[] = [
  { id: "verified", label: "Verified" },
  { id: "trending", label: "Trending" },
  { id: "new", label: "New" },
];

const SORTS: { id: SearchSort; label: string }[] = [
  { id: "mc", label: "MC" },
  { id: "volume", label: "Vol" },
  { id: "change", label: "24h" },
  { id: "age", label: "Age" },
];

const ARTIST_RING = "rgba(167,139,250,0.55)";
const ARTIST_FILL =
  "radial-gradient(circle at 30% 28%, rgba(139,92,246,0.38), rgba(18,10,36,0.94) 72%)";

function artistInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

function metricUsd(value: number, compact = true): string {
  if (!Number.isFinite(value) || value === 0) return "$0";
  return formatUsd(value, compact);
}

export function TokenSearchMenu() {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [entity, setEntity] = useState<SearchEntity>("coins");
  const [tab, setTab] = useState<SearchTab>("verified");
  const [sort, setSort] = useState<SearchSort>("mc");
  const [tokens, setTokens] = useState<TokenRow[]>([]);
  const [artists, setArtists] = useState<SpotifyBrowseArtist[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [copiedMint, setCopiedMint] = useState<string | null>(null);

  const loadTokens = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ tab, sort });
      if (query.trim()) params.set("q", query.trim());

      const response = await fetch(`/api/tokens?${params.toString()}`);
      const json = (await response.json()) as { tokens?: TokenRow[] };
      const rows = json.tokens ?? [];
      const merged = query.trim() ? rows : [...PRESET_TOKENS, ...rows];
      const deduped = Array.from(
        new Map(merged.map((token) => [token.poolAddress, token])).values(),
      );
      setTokens(sortTokens(deduped, sort));
    } catch {
      setTokens(PRESET_TOKENS);
    } finally {
      setLoading(false);
    }
  }, [query, sort, tab]);

  const loadArtists = useCallback(async () => {
    if (!query.trim()) {
      setArtists([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams({ q: query.trim(), limit: "12" });
      const response = await fetch(`/api/spotify/search?${params.toString()}`);
      const json = (await response.json()) as { artists?: SpotifyBrowseArtist[] };
      setArtists(json.artists ?? []);
    } catch {
      setArtists([]);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    if (!open) return;
    setHistory(getSearchHistory());
    const timer = setTimeout(
      entity === "coins" ? loadTokens : loadArtists,
      query.trim() ? 250 : 0,
    );
    return () => clearTimeout(timer);
  }, [entity, loadArtists, loadTokens, open, query]);

  useEffect(() => {
    function onClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    if (open) {
      document.addEventListener("mousedown", onClickOutside);
      document.addEventListener("keydown", onEscape);
    }
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  const visibleTokens = useMemo(() => {
    if (query.trim()) return tokens;
    return tokens;
  }, [query, tokens]);

  const openArtist = (artist: SpotifyBrowseArtist) => {
    if (query.trim()) addSearchHistory(query.trim());
    setOpen(false);
    router.push(artistRoutePath(artist));
  };

  const openToken = (token: TokenRow) => {
    if (token.symbol === "SOL") {
      setOpen(false);
      router.push("/vault");
      return;
    }
    if (token.symbol === "DEMO") {
      setOpen(false);
      router.push("/demo");
      return;
    }
    if (query.trim()) addSearchHistory(query.trim());
    setOpen(false);
    router.push(`/token/${token.poolAddress}`);
  };

  const quickBuy = (event: React.MouseEvent, token: TokenRow) => {
    event.stopPropagation();
    if (token.symbol === "SOL") {
      router.push("/vault");
      return;
    }
    if (token.symbol === "DEMO") {
      router.push("/demo");
      return;
    }
    setOpen(false);
    router.push(`/token/${token.poolAddress}?side=buy`);
  };

  const copyMint = async (event: React.MouseEvent, mint: string) => {
    event.stopPropagation();
    await navigator.clipboard.writeText(mint);
    setCopiedMint(mint);
    setTimeout(() => setCopiedMint(null), 1500);
  };

  return (
    <div ref={containerRef} className="relative min-w-0 flex-1">
      <div
        className={cn(
          "relative flex items-center rounded-lg border bg-zinc-900/70 transition",
          open
            ? "border-violet-500/50 ring-1 ring-violet-500/30"
            : "border-purple-900/30",
        )}
      >
        <Search className="pointer-events-none absolute left-3 h-4 w-4 text-zinc-500" />
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => setOpen(true)}
          placeholder={
            entity === "artists" ? "Search artists by name" : "Search by name, ticker, or CA"
          }
          maxLength={64}
          className="w-full bg-transparent py-2 pl-10 pr-16 text-sm text-zinc-100 outline-none"
        />
        {open && (
          <span className="absolute right-3 rounded border border-purple-900/30 px-1.5 py-0.5 text-[10px] text-zinc-500">
            Esc
          </span>
        )}
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-50 min-w-[22rem] overflow-hidden rounded-xl border border-purple-900/25 bg-[#08080d] shadow-2xl shadow-black/60 sm:min-w-[28rem]">
          <div className="flex flex-wrap gap-2 border-b border-purple-900/20 p-3">
            {ENTITY_TABS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => setEntity(id)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs transition",
                  entity === id
                    ? "border-violet-500/40 bg-violet-500/15 text-violet-200"
                    : "border-purple-900/30 text-zinc-500 hover:text-zinc-300",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {entity === "coins" && (
            <div className="flex flex-wrap gap-2 border-b border-purple-900/20 px-3 pb-3">
              {TABS.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs transition",
                    tab === id
                      ? "border-violet-500/40 bg-violet-500/15 text-violet-200"
                      : "border-purple-900/30 text-zinc-500 hover:text-zinc-300",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 border-b border-purple-900/20 px-3 py-2">
            <div className="flex items-center gap-1 text-[10px] uppercase tracking-wide text-zinc-500">
              <History className="h-3 w-3" />
              {query.trim() ? "Results" : entity === "artists" ? "Search artists" : "Coins"}
            </div>
            {entity === "coins" && (
              <div className="flex items-center gap-1">
                <span className="text-[10px] text-zinc-600">Sort</span>
                {SORTS.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSort(id)}
                    className={cn(
                      "rounded px-1.5 py-0.5 text-[10px]",
                      sort === id
                        ? "bg-violet-500/15 text-violet-300"
                        : "text-zinc-500 hover:text-zinc-300",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {!query.trim() && history.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-b border-purple-900/20 px-3 py-2">
              {history.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setQuery(item)}
                  className="rounded-full border border-purple-900/30 px-2.5 py-1 text-[11px] text-zinc-400 hover:text-zinc-200"
                >
                  {item}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  clearSearchHistory();
                  setHistory([]);
                }}
                className="text-[10px] text-zinc-600 hover:text-zinc-400"
              >
                Clear
              </button>
            </div>
          )}

          <div className="max-h-[min(24rem,calc(100dvh-12rem))] overflow-y-auto">
            {entity === "artists" ? (
              <ArtistResults
                artists={artists}
                loading={loading}
                query={query}
                onSelect={openArtist}
              />
            ) : loading ? (
              <p className="px-4 py-8 text-center text-sm text-zinc-500">Loading...</p>
            ) : visibleTokens.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-zinc-500">No coins found.</p>
            ) : (
              visibleTokens.map((token) => (
                <button
                  key={`${token.poolAddress}-${token.symbol}`}
                  type="button"
                  onClick={() => openToken(token)}
                  className="grid w-full grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-x-2.5 border-b border-purple-900/10 px-3 py-2.5 text-left text-sm transition hover:bg-violet-500/5 min-[520px]:grid-cols-[2.5rem_minmax(0,1fr)_9.5rem_4.25rem_auto]"
                >
                  <TokenAvatar token={token} />
                  <div className="min-w-0 overflow-hidden">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span
                        className={cn(
                          "shrink-0 text-[11px] font-semibold leading-none",
                          token.symbol === "SOL"
                            ? "rounded-full bg-violet-500 px-2 py-0.5 text-black"
                            : "rounded-md border border-purple-900/30 bg-zinc-900/80 px-1.5 py-0.5 text-zinc-100",
                        )}
                      >
                        {token.symbol}
                      </span>
                      <span className="min-w-0 truncate text-[11px] text-zinc-500">{token.name}</span>
                      {token.symbol !== "SOL" && (
                        <button
                          type="button"
                          onClick={(event) => copyMint(event, token.address)}
                          className="shrink-0 text-zinc-600 hover:text-zinc-400"
                          aria-label="Copy contract address"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      )}
                      {copiedMint === token.address && (
                        <span className="shrink-0 text-[10px] text-emerald-400">Copied</span>
                      )}
                    </div>
                    <p className="mt-1 truncate font-mono text-[10px] leading-none text-zinc-600">
                      {shortenAddress(token.address, 4)}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-zinc-500 min-[520px]:hidden">
                      <span>MC {metricUsd(token.marketCapUsd)}</span>
                      <span>V {metricUsd(token.volume24hUsd)}</span>
                      <span>L {metricUsd(token.liquidityUsd)}</span>
                    </div>
                  </div>

                  <div className="hidden shrink-0 grid-cols-3 gap-3 text-right min-[520px]:grid">
                    <Metric label="MC" value={metricUsd(token.marketCapUsd)} />
                    <Metric label="V" value={metricUsd(token.volume24hUsd)} />
                    <Metric label="L" value={metricUsd(token.liquidityUsd)} />
                  </div>

                  <div className="hidden shrink-0 text-right min-[520px]:block">
                    <p className={`text-xs font-mono leading-none ${percentColor(token.priceChange24h)}`}>
                      {token.priceChange24h === 0
                        ? "0%"
                        : `${token.priceChange24h > 0 ? "+" : ""}${token.priceChange24h.toFixed(1)}%`}
                    </p>
                    <p className="mt-1 text-[10px] leading-none text-zinc-600">
                      {token.txns24h === 0 ? "0 txns" : `${formatCompactNumber(token.txns24h)} txns`}
                    </p>
                  </div>

                  {token.symbol !== "SOL" && (
                    <div className="flex shrink-0 items-center gap-1">
                      <WatchlistButton
                        mint={token.address}
                        symbol={token.symbol}
                        name={token.name}
                        poolAddress={token.poolAddress}
                        imageUrl={token.imageUrl}
                        compact
                      />
                      <button
                        type="button"
                        onClick={(event) => quickBuy(event, token)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-500/90 text-black transition hover:bg-sky-400"
                        aria-label={`Quick buy ${token.symbol}`}
                      >
                        <Zap className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ArtistResults({
  artists,
  loading,
  query,
  onSelect,
}: {
  artists: SpotifyBrowseArtist[];
  loading: boolean;
  query: string;
  onSelect: (artist: SpotifyBrowseArtist) => void;
}) {
  if (!query.trim()) {
    return (
      <div className="px-4 py-8 text-center text-sm text-zinc-500">
        <Music2 className="mx-auto mb-2 h-5 w-5 text-violet-400" />
        Type an artist name — try Drake, Travis Scott, or SZA.
      </div>
    );
  }

  if (loading) {
    return <p className="px-4 py-8 text-center text-sm text-zinc-500">Searching artists…</p>;
  }

  if (artists.length === 0) {
    return <p className="px-4 py-8 text-center text-sm text-zinc-500">No artists found.</p>;
  }

  return artists.map((artist) => (
    <button
      key={`${artist.id}-${artist.name}`}
      type="button"
      onClick={() => onSelect(artist)}
      className="flex w-full items-center gap-3 border-b border-purple-900/10 px-3 py-3 text-left transition hover:bg-violet-500/5"
    >
      <div
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border"
        style={{ borderColor: ARTIST_RING, background: ARTIST_FILL }}
      >
        <div className="relative h-8 w-8 overflow-hidden rounded-full bg-black/30">
          {artist.imageUrl ? (
            <Image
              src={artist.imageUrl}
              alt={artist.name}
              fill
              className="object-cover"
              unoptimized
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[10px] font-bold text-violet-200">
              {artistInitials(artist.name)}
            </div>
          )}
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-medium text-zinc-100">{artist.name}</p>
        <p className="text-xs text-violet-300/80">{artist.genreLabel}</p>
        <p className="mt-0.5 text-[10px] text-zinc-500">
          {artist.monthlyListeners
            ? `${formatCompactNumber(artist.monthlyListeners)} monthly listeners`
            : artist.followers
              ? `${formatCompactNumber(artist.followers)} followers`
              : "Artist profile"}
        </p>
      </div>
    </button>
  ));
}

function TokenAvatar({ token }: { token: TokenRow }) {
  if (token.symbol === "SOL") {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-violet-500 text-xs font-bold text-black">
        SOL
      </div>
    );
  }

  return (
    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-zinc-800">
      {token.imageUrl ? (
        <Image src={token.imageUrl} alt={token.symbol} fill className="object-cover" unoptimized />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-zinc-400">
          {token.symbol.slice(0, 2)}
        </div>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-[2.5rem]">
      <p className="text-[10px] leading-none text-zinc-600">{label}</p>
      <p className="mt-1 truncate font-mono text-[11px] leading-none text-zinc-200">{value}</p>
    </div>
  );
}

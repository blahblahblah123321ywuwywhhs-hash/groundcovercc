"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { REFRESH_INTERVAL_MS } from "@/lib/constants";
import {
  configureBubbleForceSimulation,
  createBubbleForceSimulation,
  packArtistBubbleNodes,
  packBubbleNodes,
  setBubbleForceNodes,
  tickBubbleForceSimulation,
  type BubbleForceSimulation,
  type BubbleNode,
} from "@/lib/bubbles/layout";
import {
  ARTIST_FILTER_OPTIONS,
  BUBBLE_COUNT_OPTIONS,
  COIN_FILTER_OPTIONS,
  artistBubbleCaption,
  coinBubbleSizeValue,
  filterArtists,
  filterCoinTokens,
  type ArtistBubbleFilter,
  type BubbleCountFilter,
  type CoinBubbleFilter,
} from "@/lib/bubbles/filters";
import {
  TIMEFRAME_LABELS,
  type BubbleFeedTab,
  type BubbleTimeframe,
} from "@/lib/bubbles/metrics";
import type { TokenRow } from "@/lib/types";
import { PracticeModeCard } from "@/components/home/PracticeModeCard";
import { BubbleFilterDropdown } from "@/components/market/BubbleFilterDropdown";
import { useGenreArtists } from "@/components/trade/useGenreArtists";
import { useExperience } from "@/lib/experience/useExperience";
import { artistRoutePath, resolveArtistRouteId } from "@/lib/spotify/artist-id";
import {
  ARTIST_FILL,
  ARTIST_HIGHLIGHT_RING,
  ARTIST_RING,
  artistBubbleShadow,
} from "@/lib/bubbles/theme";
import { cn, percentColor } from "@/lib/utils";

const TIMEFRAMES: BubbleTimeframe[] = ["hour", "day", "week", "month", "year"];
const FEED_TAB: BubbleFeedTab = "verified";

function artistInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

export function CryptoBubblesHome() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const highlightArtistId = searchParams.get("highlightArtist");
  const { isDesktopWeb, isFanSimple } = useExperience();
  const canvasRef = useRef<HTMLDivElement>(null);
  const nodesRef = useRef<BubbleNode[]>([]);
  const simulationRef = useRef<BubbleForceSimulation | null>(null);
  const frameRef = useRef<number | null>(null);

  const {
    genres,
    genreId,
    setGenreId,
    artists,
    loading: artistsLoading,
    error: artistsError,
    source: artistsSource,
    reload: reloadArtists,
  } = useGenreArtists();

  const genreOptions = useMemo(
    () => genres.map((genre) => ({ id: genre.id, label: genre.label })),
    [genres],
  );

  const [tokens, setTokens] = useState<TokenRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeframe, setTimeframe] = useState<BubbleTimeframe>("day");
  const [coinFilter, setCoinFilter] = useState<CoinBubbleFilter>("marketCap");
  const [artistFilter, setArtistFilter] = useState<ArtistBubbleFilter>("monthlyListeners");
  const [bubbleCount, setBubbleCount] = useState<BubbleCountFilter>("12");
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [, setTick] = useState(0);

  const filteredTokens = useMemo(
    () => filterCoinTokens(tokens, coinFilter, bubbleCount),
    [tokens, coinFilter, bubbleCount],
  );

  const filteredArtists = useMemo(
    () => filterArtists(artists, artistFilter, bubbleCount),
    [artists, artistFilter, bubbleCount],
  );

  const loadTokens = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        tab: FEED_TAB,
        sort: coinFilter === "volume" ? "volume" : "mc",
      });
      const response = await fetch(`/api/tokens?${params.toString()}`);
      const json = (await response.json()) as { tokens?: TokenRow[]; error?: string };
      if (!response.ok) throw new Error(json.error ?? "Failed to load coins");
      setTokens((json.tokens ?? []).filter((token) => token.symbol !== "SOL" && token.symbol !== "DEMO"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load coins");
      setTokens([]);
    } finally {
      setLoading(false);
    }
  }, [coinFilter]);

  useEffect(() => {
    loadTokens();
    const interval = setInterval(loadTokens, REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [loadTokens]);

  useEffect(() => {
    const element = canvasRef.current;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setCanvasSize({ width, height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const coinSizeValue = useCallback(
    (token: TokenRow) => coinBubbleSizeValue(token, coinFilter),
    [coinFilter],
  );

  useEffect(() => {
    if (canvasSize.width <= 0 || canvasSize.height <= 0) return;
    const tokenNodes = packBubbleNodes(
      filteredTokens,
      canvasSize.width,
      canvasSize.height,
      coinSizeValue,
      timeframe,
    );
    const artistNodes = packArtistBubbleNodes(
      filteredArtists,
      canvasSize.width,
      canvasSize.height,
      tokenNodes,
      artistFilter,
    );
    nodesRef.current = [...tokenNodes, ...artistNodes];

    if (simulationRef.current) {
      setBubbleForceNodes(
        simulationRef.current,
        nodesRef.current,
        canvasSize.width,
        canvasSize.height,
      );
    } else {
      simulationRef.current = createBubbleForceSimulation(
        nodesRef.current,
        canvasSize.width,
        canvasSize.height,
      );
    }

    setTick((value) => value + 1);
  }, [
    filteredTokens,
    filteredArtists,
    canvasSize.width,
    canvasSize.height,
    coinSizeValue,
    timeframe,
    artistFilter,
  ]);

  useEffect(() => {
    if (!simulationRef.current || canvasSize.width <= 0 || canvasSize.height <= 0) return;
    configureBubbleForceSimulation(simulationRef.current, canvasSize.width, canvasSize.height);
    simulationRef.current.alpha(0.35).restart();
  }, [canvasSize.width, canvasSize.height]);

  useEffect(() => {
    return () => {
      simulationRef.current?.stop();
      simulationRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (canvasSize.width <= 0 || canvasSize.height <= 0) return;

    let lastRender = 0;
    const animate = (time: number) => {
      if (simulationRef.current) {
        tickBubbleForceSimulation(
          simulationRef.current,
          canvasSize.width,
          canvasSize.height,
        );
      }
      if (time - lastRender > 48) {
        setTick((value) => value + 1);
        lastRender = time;
      }
      frameRef.current = window.requestAnimationFrame(animate);
    };

    frameRef.current = window.requestAnimationFrame(animate);
    return () => {
      if (frameRef.current != null) window.cancelAnimationFrame(frameRef.current);
    };
  }, [canvasSize.width, canvasSize.height]);

  const nodes = nodesRef.current;

  const openToken = (token: TokenRow) => {
    router.push(`/token/${token.poolAddress}`);
  };

  const showEmpty = !loading && !artistsLoading && nodes.length === 0;

  return (
    <div className="-mx-4 flex h-[calc(100dvh-5.5rem)] flex-col overflow-hidden lg:-mx-6">
      <div className="space-y-2 border-b border-purple-900/20 px-4 py-3 lg:px-6">
        {isDesktopWeb && (
          <div className="flex flex-wrap items-center gap-2">
            {TIMEFRAMES.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setTimeframe(value)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-sm transition",
                  timeframe === value
                    ? "bg-emerald-500 text-black"
                    : "text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-200",
                )}
              >
                {TIMEFRAME_LABELS[value]}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {genreOptions.length > 0 && (
            <BubbleFilterDropdown
              label="Genre"
              value={genreId}
              options={genreOptions}
              onChange={setGenreId}
              compact={!isDesktopWeb}
            />
          )}
          <BubbleFilterDropdown
            label="Artists"
            value={artistFilter}
            options={ARTIST_FILTER_OPTIONS}
            onChange={setArtistFilter}
            compact={!isDesktopWeb}
          />
          <BubbleFilterDropdown
            label="Coins"
            value={coinFilter}
            options={COIN_FILTER_OPTIONS}
            onChange={setCoinFilter}
            compact={!isDesktopWeb}
          />
          <BubbleFilterDropdown
            label="Show"
            value={bubbleCount}
            options={BUBBLE_COUNT_OPTIONS}
            onChange={setBubbleCount}
            align="right"
            compact={!isDesktopWeb}
          />
          <button
            type="button"
            onClick={() => {
              loadTokens();
              reloadArtists();
            }}
            className="ml-auto rounded-full border border-purple-900/30 p-2 text-zinc-400 hover:text-zinc-200"
            aria-label="Refresh market"
          >
            <RefreshCw
              className={cn("h-4 w-4", (loading || artistsLoading) && "animate-spin")}
            />
          </button>
        </div>

        {!isDesktopWeb && (
          <p className="text-xs text-zinc-500">Purple = artists · green/red = coins</p>
        )}
      </div>

      {isFanSimple && <PracticeModeCard />}

      <div className="flex flex-wrap items-center gap-2 border-b border-purple-900/15 px-4 py-2 lg:px-6">
        <span className="rounded-full bg-zinc-800/80 px-3 py-1 text-xs text-zinc-300">
          Filter bubbles with the menus above
        </span>
        {artistsSource === "fallback" && (
          <span className="text-[10px] text-zinc-600">Demo artists until Spotify API</span>
        )}
        {isDesktopWeb && (
          <Link href="/trade" className="ml-auto text-xs text-zinc-500 hover:text-violet-300">
            Pro table view
          </Link>
        )}
        {!isDesktopWeb && (
          <Link href="/demo" className="ml-auto text-xs text-sky-400/80 hover:text-sky-300">
            Try practice mode
          </Link>
        )}
      </div>

      {(error || artistsError) && (
        <div className="mx-4 mt-3 rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-2 text-sm text-rose-300 lg:mx-6">
          {error ?? artistsError}
        </div>
      )}

      <div ref={canvasRef} className="relative min-h-0 flex-1 overflow-hidden bg-[#030305]">
        {(loading || artistsLoading) && nodes.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-zinc-500">
            Loading market…
          </div>
        ) : showEmpty ? (
          <div className="flex h-full items-center justify-center text-sm text-zinc-500">
            No coins or artists match these filters.
          </div>
        ) : (
          nodes.map((node) => {
            if (node.kind === "artist" && node.artist) {
              const artist = node.artist;
              const caption = artistBubbleCaption(artist, artistFilter);
              const artistId = resolveArtistRouteId(artist);
              const isHighlighted = highlightArtistId === artistId;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => router.push(artistRoutePath(artist))}
                  className={cn(
                    "absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border text-center transition-[transform,box-shadow] duration-300 ease-out will-change-transform hover:scale-[1.04]",
                    isHighlighted && "ring-2 ring-zinc-300/80 ring-offset-2 ring-offset-[#030305]",
                  )}
                  style={{
                    left: node.x,
                    top: node.y,
                    width: node.r * 2,
                    height: node.r * 2,
                    borderColor: isHighlighted ? ARTIST_HIGHLIGHT_RING : ARTIST_RING,
                    background: ARTIST_FILL,
                    boxShadow: artistBubbleShadow(isHighlighted),
                  }}
                  title={`${artist.name} · ${caption}`}
                >
                  <div className="relative mb-1 h-8 w-8 overflow-hidden rounded-full bg-black/30">
                    {artist.imageUrl ? (
                      <Image
                        src={artist.imageUrl}
                        alt={artist.name}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[10px] font-bold text-zinc-300">
                        {artistInitials(artist.name)}
                      </div>
                    )}
                  </div>
                  <span className="max-w-[5.5rem] truncate px-1 text-xs font-semibold leading-none text-zinc-50">
                    {artist.name.split(" ")[0]}
                  </span>
                  <span className="mt-1 max-w-[5.5rem] truncate px-1 text-[10px] text-zinc-400">
                    {caption}
                  </span>
                </button>
              );
            }

            const token = node.token;
            if (!token) return null;

            const positive = node.changePct >= 0;
            const glow = positive ? "rgba(34,197,94,0.45)" : "rgba(244,63,94,0.45)";
            const ring = positive ? "rgba(74,222,128,0.55)" : "rgba(251,113,133,0.55)";
            const fill = positive
              ? "radial-gradient(circle at 30% 28%, rgba(34,197,94,0.35), rgba(6,40,20,0.92) 72%)"
              : "radial-gradient(circle at 30% 28%, rgba(244,63,94,0.32), rgba(40,8,14,0.92) 72%)";

            return (
              <button
                key={node.id}
                type="button"
                onClick={() => openToken(token)}
                className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border text-center transition-transform hover:scale-[1.04]"
                style={{
                  left: node.x,
                  top: node.y,
                  width: node.r * 2,
                  height: node.r * 2,
                  borderColor: ring,
                  background: fill,
                  boxShadow: `0 0 28px ${glow}, inset 0 0 18px rgba(255,255,255,0.04)`,
                }}
                title={`${token.name} (${token.symbol})`}
              >
                <div className="relative mb-1 h-7 w-7 overflow-hidden rounded-full bg-black/30">
                  {token.imageUrl ? (
                    <Image
                      src={token.imageUrl}
                      alt={token.symbol}
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[10px] font-bold text-zinc-300">
                      {token.symbol.slice(0, 2)}
                    </div>
                  )}
                </div>
                <span className="text-sm font-semibold leading-none text-zinc-50">{token.symbol}</span>
                <span className={cn("mt-1 text-xs font-mono", percentColor(node.changePct))}>
                  {node.changePct >= 0 ? "+" : ""}
                  {node.changePct.toFixed(1)}%
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, RefreshCw } from "lucide-react";
import { REFRESH_INTERVAL_MS } from "@/lib/constants";
import {
  packArtistBubbleNodes,
  packBubbleNodes,
  stepBubblePhysics,
  type BubbleNode,
} from "@/lib/bubbles/layout";
import {
  METRIC_LABELS,
  TIMEFRAME_LABELS,
  type BubbleFeedTab,
  type BubbleMetric,
  type BubbleTimeframe,
} from "@/lib/bubbles/metrics";
import type { TokenRow } from "@/lib/types";
import { PracticeModeCard } from "@/components/home/PracticeModeCard";
import { useGenreArtists } from "@/components/trade/useGenreArtists";
import { useExperience } from "@/lib/experience/useExperience";
import { cn, percentColor } from "@/lib/utils";

const TIMEFRAMES: BubbleTimeframe[] = ["hour", "day", "week", "month", "year"];
const METRICS: BubbleMetric[] = ["mc", "volume", "liquidity"];
const FEED_TAB: BubbleFeedTab = "verified";

const ARTIST_RING = "rgba(167,139,250,0.55)";
const ARTIST_GLOW = "rgba(139,92,246,0.4)";
const ARTIST_FILL =
  "radial-gradient(circle at 30% 28%, rgba(139,92,246,0.38), rgba(18,10,36,0.94) 72%)";

function artistInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

export function CryptoBubblesHome() {
  const router = useRouter();
  const { isDesktopWeb, isFanSimple } = useExperience();
  const canvasRef = useRef<HTMLDivElement>(null);
  const nodesRef = useRef<BubbleNode[]>([]);
  const frameRef = useRef<number | null>(null);

  const {
    genres,
    genreId,
    setGenreId,
    artists,
    loading: artistsLoading,
    error: artistsError,
    source: artistsSource,
    selectedLabel,
    reload: reloadArtists,
  } = useGenreArtists();

  const [tokens, setTokens] = useState<TokenRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeframe, setTimeframe] = useState<BubbleTimeframe>("day");
  const [metric, setMetric] = useState<BubbleMetric>("mc");
  const [metricOpen, setMetricOpen] = useState(false);
  const [genreOpen, setGenreOpen] = useState(false);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [, setTick] = useState(0);

  const loadTokens = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ tab: FEED_TAB, sort: metric === "volume" ? "volume" : "mc" });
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
  }, [metric]);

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

  useEffect(() => {
    if (canvasSize.width <= 0 || canvasSize.height <= 0) return;
    const tokenNodes = packBubbleNodes(
      tokens,
      canvasSize.width,
      canvasSize.height,
      metric,
      timeframe,
    );
    const artistNodes = packArtistBubbleNodes(
      artists,
      canvasSize.width,
      canvasSize.height,
      tokenNodes,
    );
    nodesRef.current = [...tokenNodes, ...artistNodes];
    setTick((value) => value + 1);
  }, [tokens, artists, canvasSize.width, canvasSize.height, metric, timeframe]);

  useEffect(() => {
    if (canvasSize.width <= 0 || canvasSize.height <= 0) return;

    let lastRender = 0;
    const animate = (time: number) => {
      stepBubblePhysics(nodesRef.current, canvasSize.width, canvasSize.height);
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
  }, [canvasSize.width, canvasSize.height, tokens, artists, metric, timeframe]);

  const nodes = nodesRef.current;

  const openToken = (token: TokenRow) => {
    router.push(`/token/${token.poolAddress}`);
  };

  const genrePicker = (
    <div className="relative">
      <button
        type="button"
        onClick={() => setGenreOpen((open) => !open)}
        className="inline-flex items-center gap-2 rounded-full border border-purple-900/30 bg-zinc-900/60 px-3 py-1.5 text-sm text-zinc-200"
      >
        {selectedLabel}
        <ChevronDown className="h-4 w-4 text-zinc-500" />
      </button>
      {genreOpen && (
        <div className="absolute left-0 top-full z-20 mt-2 max-h-64 min-w-[10rem] overflow-y-auto rounded-xl border border-purple-900/25 bg-[#0a0a0f] shadow-xl">
          {genres.map((genre) => (
            <button
              key={genre.id}
              type="button"
              onClick={() => {
                setGenreId(genre.id);
                setGenreOpen(false);
              }}
              className={cn(
                "block w-full px-3 py-2 text-left text-sm hover:bg-violet-500/10",
                genreId === genre.id ? "text-violet-300" : "text-zinc-300",
              )}
            >
              {genre.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const toolbar = useMemo(
    () => (
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-purple-900/20 px-4 py-3 lg:px-6">
        {isDesktopWeb ? (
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
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {genrePicker}
            <p className="text-xs text-zinc-500">Purple = artists · green/red = coins</p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {isDesktopWeb && genrePicker}

          {isDesktopWeb && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMetricOpen((open) => !open)}
                className="inline-flex items-center gap-2 rounded-full border border-purple-900/30 bg-zinc-900/60 px-3 py-1.5 text-sm text-zinc-200"
              >
                {METRIC_LABELS[metric]}
                <ChevronDown className="h-4 w-4 text-zinc-500" />
              </button>
              {metricOpen && (
                <div className="absolute right-0 top-full z-20 mt-2 min-w-[12rem] overflow-hidden rounded-xl border border-purple-900/25 bg-[#0a0a0f] shadow-xl">
                  {METRICS.map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => {
                        setMetric(value);
                        setMetricOpen(false);
                      }}
                      className={cn(
                        "block w-full px-3 py-2 text-left text-sm hover:bg-violet-500/10",
                        metric === value ? "text-violet-300" : "text-zinc-300",
                      )}
                    >
                      {METRIC_LABELS[value]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              loadTokens();
              reloadArtists();
            }}
            className="rounded-full border border-purple-900/30 p-2 text-zinc-400 hover:text-zinc-200"
            aria-label="Refresh market"
          >
            <RefreshCw
              className={cn("h-4 w-4", (loading || artistsLoading) && "animate-spin")}
            />
          </button>
        </div>
      </div>
    ),
    [
      artistsLoading,
      genreId,
      genreOpen,
      genres,
      isDesktopWeb,
      loadTokens,
      loading,
      metric,
      metricOpen,
      reloadArtists,
      selectedLabel,
      setGenreId,
      timeframe,
    ],
  );

  const showEmpty = !loading && !artistsLoading && nodes.length === 0;

  return (
    <div className="-mx-4 flex h-[calc(100dvh-5.5rem)] flex-col overflow-hidden lg:-mx-6">
      {toolbar}

      {isFanSimple && <PracticeModeCard />}

      <div className="flex flex-wrap items-center gap-2 border-b border-purple-900/15 px-4 py-2 lg:px-6">
        <span className="rounded-full bg-violet-500/15 px-3 py-1 text-xs text-violet-300">
          Verified coins + artists by genre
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
            No coins or artists to display yet.
          </div>
        ) : (
          nodes.map((node) => {
            if (node.kind === "artist" && node.artist) {
              const artist = node.artist;
              return (
                <a
                  key={node.id}
                  href={artist.url}
                  target="_blank"
                  rel="noreferrer"
                  className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border text-center transition-transform hover:scale-[1.04]"
                  style={{
                    left: node.x,
                    top: node.y,
                    width: node.r * 2,
                    height: node.r * 2,
                    borderColor: ARTIST_RING,
                    background: ARTIST_FILL,
                    boxShadow: `0 0 28px ${ARTIST_GLOW}, inset 0 0 18px rgba(255,255,255,0.04)`,
                  }}
                  title={`${artist.name} · ${artist.genreLabel}`}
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
                      <div className="flex h-full w-full items-center justify-center text-[10px] font-bold text-violet-200">
                        {artistInitials(artist.name)}
                      </div>
                    )}
                  </div>
                  <span className="max-w-[5.5rem] truncate px-1 text-xs font-semibold leading-none text-zinc-50">
                    {artist.name.split(" ")[0]}
                  </span>
                  <span className="mt-1 max-w-[5.5rem] truncate px-1 text-[10px] text-violet-300/90">
                    {artist.genreLabel}
                  </span>
                </a>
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

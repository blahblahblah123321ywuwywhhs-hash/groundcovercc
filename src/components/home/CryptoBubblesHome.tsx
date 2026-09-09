"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { REFRESH_INTERVAL_MS } from "@/lib/constants";
import { MarketBubbleCanvas } from "@/components/home/MarketBubbleCanvas";
import {
  configureBubbleForceSimulation,
  createBubbleForceSimulation,
  findBubbleAtPoint,
  packArtistBubbleNodes,
  packBubbleNodes,
  pinBubbleForDrag,
  releaseBubbleFromDrag,
  resolveBubblePlayfield,
  setBubbleForceNodes,
  tickBubbleForceSimulation,
  type BubbleForceSimulation,
  type BubbleNode,
} from "@/lib/bubbles/layout";
import {
  ARTIST_FILTER_OPTIONS,
  BUBBLE_COUNT_OPTIONS,
  COIN_FILTER_OPTIONS,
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
import { HoardMarketIntroBanner } from "@/components/experience/HoardMarketIntroBanner";
import { FeaturedArtistSpotlight } from "@/components/market/FeaturedArtistSpotlight";
import { BubbleFilterDropdown } from "@/components/market/BubbleFilterDropdown";
import { MarketSubNav } from "@/components/market/MarketSubNav";
import { useGenreArtists } from "@/components/trade/useGenreArtists";
import { useExperience } from "@/lib/experience/useExperience";
import { artistRoutePath, resolveArtistRouteId } from "@/lib/spotify/artist-id";
import { AppearanceModeToggle } from "@/components/settings/AppearanceModeToggle";
import { cn } from "@/lib/utils";

const TIMEFRAMES: BubbleTimeframe[] = ["hour", "day", "week", "month", "year"];
const FEED_TAB: BubbleFeedTab = "verified";
const DRAG_CLICK_THRESHOLD_PX = 6;

export function CryptoBubblesHome() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const highlightArtistId = searchParams.get("highlightArtist");
  const { isDesktopWeb, isFanSimple } = useExperience();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const nodesRef = useRef<BubbleNode[]>([]);
  const simulationRef = useRef<BubbleForceSimulation | null>(null);
  const frameRef = useRef<number | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    node: BubbleNode;
    startX: number;
    startY: number;
    anchorX: number;
    anchorY: number;
    moved: boolean;
  } | null>(null);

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
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const canvasSize = {
    width: Math.min(containerSize.width, containerSize.height),
    height: Math.min(containerSize.width, containerSize.height),
  };
  const [draggedId, setDraggedId] = useState<string | null>(null);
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
    const element = containerRef.current;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setContainerSize({ width, height });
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
    dragRef.current = null;
    setDraggedId(null);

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
        tickBubbleForceSimulation(
          simulationRef.current,
          canvasSize.width,
          canvasSize.height,
        );
      }
      if (time - lastRender > 16) {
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
  const freeBubbleMotion =
    draggedId != null || nodes.some((node) => (node.springStrength ?? 0) > 0);

  const getCanvasPoint = useCallback((clientX: number, clientY: number) => {
    const element = canvasRef.current;
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  }, []);

  const clampDragPoint = useCallback(
    (node: BubbleNode, x: number, y: number) => {
      const field = resolveBubblePlayfield(canvasSize.width, canvasSize.height);
      const inset = node.r * 0.18;
      return {
        x: Math.max(field.left + inset, Math.min(field.right - inset, x)),
        y: Math.max(field.top + inset, Math.min(field.bottom - inset, y)),
      };
    },
    [canvasSize.height, canvasSize.width],
  );

  const openArtist = useCallback(
    (artist: NonNullable<BubbleNode["artist"]>) => {
      router.push(artistRoutePath(artist));
    },
    [router],
  );

  const openToken = useCallback(
    (token: TokenRow) => {
      router.push(`/token/${token.poolAddress}`);
    },
    [router],
  );

  const handleCanvasPointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return;
      const point = getCanvasPoint(event.clientX, event.clientY);
      if (!point || canvasSize.width <= 0 || canvasSize.height <= 0) return;

      const node = findBubbleAtPoint(nodesRef.current, point.x, point.y);
      if (!node) return;

      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      const clamped = clampDragPoint(node, point.x, point.y);
      pinBubbleForDrag(node, clamped.x, clamped.y);
      simulationRef.current?.alpha(0.55).restart();
      dragRef.current = {
        pointerId: event.pointerId,
        node,
        startX: event.clientX,
        startY: event.clientY,
        anchorX: clamped.x,
        anchorY: clamped.y,
        moved: false,
      };
      setDraggedId(node.id);
      setTick((value) => value + 1);
    },
    [canvasSize.height, canvasSize.width, clampDragPoint, getCanvasPoint],
  );

  const handleCanvasPointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;

      const point = getCanvasPoint(event.clientX, event.clientY);
      if (!point) return;

      if (
        !drag.moved &&
        Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) >=
          DRAG_CLICK_THRESHOLD_PX
      ) {
        drag.moved = true;
      }

      const clamped = clampDragPoint(drag.node, point.x, point.y);
      pinBubbleForDrag(drag.node, clamped.x, clamped.y);
      simulationRef.current?.alpha(0.45).restart();
      setTick((value) => value + 1);
    },
    [canvasSize.height, canvasSize.width, clampDragPoint, getCanvasPoint],
  );

  const finishCanvasPointer = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;

      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }

      releaseBubbleFromDrag(
        drag.node,
        resolveBubblePlayfield(canvasSize.width, canvasSize.height),
      );
      simulationRef.current?.velocityDecay(0.28).alpha(0.92).restart();

      if (!drag.moved) {
        if (drag.node.kind === "artist" && drag.node.artist) {
          openArtist(drag.node.artist);
        } else if (drag.node.token) {
          openToken(drag.node.token);
        }
      }

      dragRef.current = null;
      setDraggedId(null);
      setTick((value) => value + 1);
    },
    [canvasSize.height, canvasSize.width, openArtist, openToken],
  );

  const showEmpty = !loading && !artistsLoading && nodes.length === 0;

  const spotlightToken = useMemo(() => {
    if (filteredTokens.length === 0) return null;
    return [...filteredTokens].sort((a, b) => b.marketCapUsd - a.marketCapUsd)[0] ?? null;
  }, [filteredTokens]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <MarketSubNav />
      <div className="shrink-0 space-y-1.5 border-b border-zinc-800/40 px-3 py-2 lg:px-4">
        {isDesktopWeb && (
          <div className="flex flex-wrap items-center gap-1.5">
            {TIMEFRAMES.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setTimeframe(value)}
                className={cn(
                  "rounded-full px-3 py-1 text-sm transition",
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
            className="ml-auto rounded-full bg-zinc-900/70 p-2 text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-200"
            aria-label="Refresh market"
          >
            <RefreshCw
              className={cn("h-4 w-4", (loading || artistsLoading) && "animate-spin")}
            />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <AppearanceModeToggle />
          <span className="rounded-full bg-zinc-800/80 px-2.5 py-0.5 text-[11px] text-zinc-400">
            Drag bubbles · release eases back to center
          </span>
          {!isDesktopWeb && (
            <span className="text-[11px] text-zinc-500">Grey = artists · green/red = coins</span>
          )}
          {artistsSource === "fallback" && (
            <span className="text-[10px] text-zinc-600">Demo artists until Spotify API</span>
          )}
          {isDesktopWeb && (
            <Link
              href="/trade"
              className="ml-auto text-[11px] text-zinc-500 hover:text-zinc-300"
            >
              Pro table view
            </Link>
          )}
          <Link
            href="/hoarding"
            className={cn(
              "text-[11px] text-emerald-400/80 hover:text-emerald-300",
              isDesktopWeb ? "ml-auto" : "",
            )}
          >
            Hoarding board
          </Link>
          {!isDesktopWeb && (
            <Link href="/demo" className="text-[11px] text-sky-400/80 hover:text-sky-300">
              Practice mode
            </Link>
          )}
        </div>
      </div>

      <HoardMarketIntroBanner />
      {isFanSimple && <FeaturedArtistSpotlight token={spotlightToken} />}
      {isFanSimple && <PracticeModeCard />}

      {(error || artistsError) && (
        <div className="mx-3 mt-2 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-sm text-rose-300 lg:mx-4">
          {error ?? artistsError}
        </div>
      )}

      <div
        ref={containerRef}
        className="relative flex min-h-0 flex-1 items-center justify-center touch-none px-4 py-3 sm:px-5 sm:py-4"
      >
        <div
          ref={canvasRef}
          className={cn(
            "relative aspect-square max-h-full max-w-full overflow-hidden bg-background",
            freeBubbleMotion ? "cursor-grabbing" : "cursor-grab",
          )}
          style={
            canvasSize.width > 0
              ? { width: canvasSize.width, height: canvasSize.height }
              : undefined
          }
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={finishCanvasPointer}
          onPointerCancel={finishCanvasPointer}
        >
          {(loading || artistsLoading) && nodes.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-zinc-500">
              Loading market…
            </div>
          ) : showEmpty ? (
            <div className="flex h-full items-center justify-center text-sm text-zinc-500">
              No coins or artists match these filters.
            </div>
          ) : canvasSize.width > 0 ? (
            <MarketBubbleCanvas
              nodes={nodes}
              width={canvasSize.width}
              height={canvasSize.height}
              draggedId={draggedId}
              artistFilter={artistFilter}
              highlightArtistId={highlightArtistId}
              resolveArtistId={resolveArtistRouteId}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

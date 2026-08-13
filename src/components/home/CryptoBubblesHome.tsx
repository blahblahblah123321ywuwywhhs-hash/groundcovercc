"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, RefreshCw } from "lucide-react";
import { PRESET_TOKENS } from "@/lib/search/presets";
import { REFRESH_INTERVAL_MS } from "@/lib/constants";
import { packBubbleNodes, stepBubblePhysics, type BubbleNode } from "@/lib/bubbles/layout";
import {
  METRIC_LABELS,
  TIMEFRAME_LABELS,
  type BubbleFeedTab,
  type BubbleMetric,
  type BubbleTimeframe,
} from "@/lib/bubbles/metrics";
import type { TokenRow } from "@/lib/types";
import { useExperience } from "@/lib/experience/useExperience";
import { cn, percentColor } from "@/lib/utils";

const TIMEFRAMES: BubbleTimeframe[] = ["hour", "day", "week", "month", "year"];
const METRICS: BubbleMetric[] = ["mc", "volume", "liquidity"];
const FEED_TABS: { id: BubbleFeedTab; label: string }[] = [
  { id: "verified", label: "Verified" },
  { id: "trending", label: "Trending" },
  { id: "new", label: "New" },
];

export function CryptoBubblesHome() {
  const router = useRouter();
  const { isDesktopWeb } = useExperience();
  const canvasRef = useRef<HTMLDivElement>(null);
  const nodesRef = useRef<BubbleNode[]>([]);
  const frameRef = useRef<number | null>(null);

  const [tokens, setTokens] = useState<TokenRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeframe, setTimeframe] = useState<BubbleTimeframe>("day");
  const [metric, setMetric] = useState<BubbleMetric>("mc");
  const [tab, setTab] = useState<BubbleFeedTab>("verified");
  const [metricOpen, setMetricOpen] = useState(false);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [, setTick] = useState(0);

  const loadTokens = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ tab, sort: metric === "volume" ? "volume" : "mc" });
      const response = await fetch(`/api/tokens?${params.toString()}`);
      const json = (await response.json()) as { tokens?: TokenRow[]; error?: string };
      if (!response.ok) throw new Error(json.error ?? "Failed to load coins");
      const rows = json.tokens ?? [];
      const merged = Array.from(
        new Map([...PRESET_TOKENS, ...rows].map((token) => [token.poolAddress, token])).values(),
      );
      setTokens(merged.filter((token) => token.symbol !== "SOL"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load coins");
      setTokens(PRESET_TOKENS.filter((token) => token.symbol !== "SOL"));
    } finally {
      setLoading(false);
    }
  }, [metric, tab]);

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
    nodesRef.current = packBubbleNodes(tokens, canvasSize.width, canvasSize.height, metric, timeframe);
    setTick((value) => value + 1);
  }, [tokens, canvasSize.width, canvasSize.height, metric, timeframe]);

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
  }, [canvasSize.width, canvasSize.height, tokens, metric, timeframe]);

  const nodes = nodesRef.current;

  const openToken = (token: TokenRow) => {
    if (token.symbol === "DEMO") {
      router.push("/demo");
      return;
    }
    router.push(`/token/${token.poolAddress}`);
  };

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
          <p className="text-sm text-zinc-400">Tap a bubble to open a coin</p>
        )}

        {isDesktopWeb && (
          <div className="flex flex-wrap items-center gap-2">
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

            <button
              type="button"
              onClick={loadTokens}
              className="rounded-full border border-purple-900/30 p-2 text-zinc-400 hover:text-zinc-200"
              aria-label="Refresh coins"
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            </button>
          </div>
        )}
      </div>
    ),
    [isDesktopWeb, loadTokens, loading, metric, metricOpen, timeframe],
  );

  return (
    <div className="-mx-4 flex min-h-[calc(100dvh-4.25rem)] flex-col lg:-mx-6">
      {toolbar}

      <div className="flex flex-wrap gap-2 border-b border-purple-900/15 px-4 py-2 lg:px-6">
        {FEED_TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              "rounded-full px-3 py-1 text-xs transition",
              tab === id
                ? "bg-violet-500/15 text-violet-300"
                : "text-zinc-500 hover:text-zinc-300",
            )}
          >
            {label}
          </button>
        ))}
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

      {error && (
        <div className="mx-4 mt-3 rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-2 text-sm text-rose-300 lg:mx-6">
          {error}
        </div>
      )}

      <div ref={canvasRef} className="relative min-h-0 flex-1 overflow-hidden bg-[#030305]">
        {loading && nodes.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-zinc-500">
            Loading market bubbles…
          </div>
        ) : nodes.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-zinc-500">
            No coins to display yet.
          </div>
        ) : (
          nodes.map((node) => {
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
                onClick={() => openToken(node.token)}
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
                title={`${node.token.name} (${node.token.symbol})`}
              >
                <div className="relative mb-1 h-7 w-7 overflow-hidden rounded-full bg-black/30">
                  {node.token.imageUrl ? (
                    <Image
                      src={node.token.imageUrl}
                      alt={node.token.symbol}
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[10px] font-bold text-zinc-300">
                      {node.token.symbol.slice(0, 2)}
                    </div>
                  )}
                </div>
                <span className="text-sm font-semibold leading-none text-zinc-50">
                  {node.token.symbol}
                </span>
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

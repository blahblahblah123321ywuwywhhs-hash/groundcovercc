"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Minus, Plus, RefreshCw } from "lucide-react";
import {
  HOLDER_CATEGORY_COLORS,
  HOLDER_CATEGORY_LABELS,
  type DemoHolder,
} from "@/lib/demo/holders";
import { DEMO_MINT } from "@/lib/demo/demo-coin";
import {
  getBubblemapsEmbedUrl,
  getBubblemapsPartnerUrl,
} from "@/lib/holders/live-holders";
import { shortenAddress } from "@/lib/format";
import { cn } from "@/lib/utils";

interface BubbleHolder {
  address: string;
  label: string;
  percent: number;
  balance: number;
  category: DemoHolder["category"];
}

interface LiveBubbleMapProps {
  mint: string;
  refreshKey?: number;
  pollMs?: number;
  /** Shorter strip for trade terminal top row */
  compact?: boolean;
  /** Fixed small corner tile (demo terminal) */
  corner?: boolean;
  /** Expand to fill parent height (demo right rail) */
  fill?: boolean;
  /** Pinch / wheel zoom on live bubble canvas */
  zoomable?: boolean;
  /** Default tab when compact */
  defaultView?: MapView;
}

type MapView = "bubblemaps" | "live";

function jitterPercent(value: number, seed: number): number {
  const wave = Math.sin(seed / 4000 + value) * 0.35;
  return Math.max(value + wave, 0.1);
}

export function LiveBubbleMap({
  mint,
  refreshKey = 0,
  pollMs = 12_000,
  compact = false,
  corner = false,
  fill = false,
  zoomable = false,
  defaultView,
}: LiveBubbleMapProps) {
  const isDemo = mint === DEMO_MINT || mint.startsWith("DEMO");
  const [holders, setHolders] = useState<BubbleHolder[]>([]);
  const [bubblemapsUrl, setBubblemapsUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [panning, setPanning] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);
  const panSession = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(
    null,
  );
  const initialView = defaultView ?? (isDemo ? "live" : "bubblemaps");
  const [view, setView] = useState<MapView>(initialView);

  const embedUrl = useMemo(() => getBubblemapsPartnerUrl(mint), [mint]);
  const externalUrl = useMemo(() => getBubblemapsEmbedUrl(mint), [mint]);

  const loadHolders = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/token/${encodeURIComponent(mint)}/holders`);
      const json = (await response.json()) as {
        holders?: BubbleHolder[];
        bubblemapsUrl?: string;
      };
      setHolders(json.holders ?? []);
      setBubblemapsUrl(json.bubblemapsUrl ?? externalUrl);
      setTick((value) => value + 1);
    } catch {
      setHolders([]);
    } finally {
      setLoading(false);
    }
  }, [externalUrl, mint]);

  useEffect(() => {
    loadHolders();
    const interval = setInterval(loadHolders, pollMs);
    return () => clearInterval(interval);
  }, [loadHolders, pollMs, refreshKey]);

  const positioned = useMemo(() => {
    const now = Date.now() + tick * 1000;
    return holders
      .map((holder, index) => {
        const percent = jitterPercent(holder.percent, now + index * 500);
        const size = Math.max(
          fill ? 36 : corner ? 28 : compact ? 44 : 56,
          Math.sqrt(percent) * (fill ? 34 : corner ? 22 : 46),
        );
        const angle = (index / Math.max(holders.length, 1)) * Math.PI * 2 + tick * 0.08;
        const spread = fill ? 38 : 28;
        const radius = spread + index * (fill ? 10 : 8) + Math.sin(tick * 0.15 + index) * (fill ? 10 : 8);
        return {
          ...holder,
          percent,
          size,
          x: 50 + Math.cos(angle) * radius,
          y: 50 + Math.sin(angle) * radius,
          z: Math.round(size),
        };
      })
      .sort((a, b) => a.z - b.z);
  }, [corner, compact, fill, holders, tick]);

  const clampZoom = useCallback((value: number) => Math.min(2.5, Math.max(0.45, value)), []);

  const adjustZoom = useCallback(
    (delta: number) => {
      setZoom((value) => clampZoom(Number((value + delta).toFixed(2))));
    },
    [clampZoom],
  );

  useEffect(() => {
    if (!zoomable || view !== "live") return;
    const node = canvasRef.current;
    if (!node) return;

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const delta = event.deltaY > 0 ? -0.12 : 0.12;
      setZoom((value) => clampZoom(Number((value + delta).toFixed(2))));
    };

    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [clampZoom, view, zoomable]);

  const onCanvasPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!zoomable || view !== "live") return;
    panSession.current = {
      startX: event.clientX,
      startY: event.clientY,
      originX: pan.x,
      originY: pan.y,
    };
    setPanning(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onCanvasPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!panSession.current) return;
    setPan({
      x: panSession.current.originX + (event.clientX - panSession.current.startX),
      y: panSession.current.originY + (event.clientY - panSession.current.startY),
    });
  };

  const onCanvasPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    panSession.current = null;
    setPanning(false);
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // ignore
    }
  };

  const mapHeight = fill ? "h-full" : corner ? "h-full" : compact ? "h-full min-h-[120px]" : "h-[420px]";
  const liveHeight = fill ? "h-full min-h-0" : corner ? "h-full" : compact ? "h-full min-h-[120px]" : "min-h-[380px]";

  const zoomControls = zoomable ? (
    <div className="inline-flex items-center rounded-md border border-purple-900/30">
      <button
        type="button"
        aria-label="Zoom out"
        onClick={() => adjustZoom(-0.15)}
        className="rounded-l-md px-1.5 py-1 text-zinc-400 hover:text-zinc-200"
      >
        <Minus className="h-3 w-3" />
      </button>
      <span className="min-w-[2.5rem] border-x border-purple-900/30 px-1 text-center text-[10px] text-zinc-500">
        {Math.round(zoom * 100)}%
      </span>
      <button
        type="button"
        aria-label="Zoom in"
        onClick={() => adjustZoom(0.15)}
        className="rounded-r-md px-1.5 py-1 text-zinc-400 hover:text-zinc-200"
      >
        <Plus className="h-3 w-3" />
      </button>
    </div>
  ) : null;

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex rounded-lg border border-purple-900/30 p-0.5">
        <button
          type="button"
          onClick={() => setView("bubblemaps")}
          className={cn(
            "rounded-md px-2.5 py-1.5 text-xs transition",
            view === "bubblemaps"
              ? "bg-violet-500/15 text-violet-200"
              : "text-zinc-500 hover:text-zinc-300",
          )}
        >
          Bubblemaps
        </button>
        <button
          type="button"
          onClick={() => setView("live")}
          className={cn(
            "rounded-md px-2.5 py-1.5 text-xs transition",
            view === "live"
              ? "bg-violet-500/15 text-violet-200"
              : "text-zinc-500 hover:text-zinc-300",
          )}
        >
          Live
        </button>
      </div>
      <button
        type="button"
        onClick={loadHolders}
        className="inline-flex items-center gap-1 rounded-lg border border-purple-900/30 px-2.5 py-1.5 text-xs text-zinc-400 hover:text-zinc-200"
      >
        <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
        {!compact && "Refresh"}
      </button>
      {zoomControls}
      {!compact && (bubblemapsUrl ?? externalUrl) && (
        <a
          href={bubblemapsUrl ?? externalUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-lg border border-violet-500/30 px-2.5 py-1.5 text-xs text-violet-300 hover:text-violet-200"
        >
          Open full map
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
    </div>
  );

  return (
    <div className={cn("flex h-full min-h-0 flex-col", compact ? "gap-1" : "space-y-4")}>
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="max-w-xl text-xs text-zinc-500">
            Axiom uses{" "}
            <a
              href="https://bubblemaps.io"
              target="_blank"
              rel="noreferrer"
              className="text-violet-300 hover:text-violet-200"
            >
              Bubblemaps
            </a>{" "}
            for holder clusters — no public Axiom API. Live view polls Solana RPC and animates share
            changes.
          </p>
          {toolbar}
        </div>
      )}

      {compact && !corner && !fill && (
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
          {toolbar}
        </div>
      )}

      <div className={cn("min-h-0 flex-1", fill && "h-full")}>
      {view === "bubblemaps" ? (
        <div className="overflow-hidden rounded-2xl border border-purple-900/20 bg-[#06060a]">
          {isDemo ? (
            <div
              className={cn(
                "flex items-center justify-center px-6 text-center text-sm text-zinc-500",
                mapHeight,
              )}
            >
              Demo coin has no Bubblemaps entry — switch to Live for animated practice bubbles.
            </div>
          ) : (
            <iframe
              title={`Bubblemaps holder map for ${shortenAddress(mint, 4)}`}
              src={embedUrl}
              className={cn("w-full border-0 bg-[#06060a]", mapHeight)}
              loading="lazy"
              referrerPolicy="no-referrer"
            />
          )}
        </div>
      ) : (
        <>
          <div
            ref={canvasRef}
            className={cn(
              "relative overflow-hidden rounded-xl border border-purple-900/20 bg-[radial-gradient(ellipse_at_center,rgba(124,58,237,0.18),transparent_60%),radial-gradient(circle_at_20%_80%,rgba(56,189,248,0.08),transparent_40%),#06060a]",
              liveHeight,
              zoomable && (panning ? "cursor-grabbing" : "cursor-grab"),
            )}
            onPointerDown={onCanvasPointerDown}
            onPointerMove={onCanvasPointerMove}
            onPointerUp={onCanvasPointerUp}
            onPointerCancel={onCanvasPointerUp}
          >
            <div
              className="absolute inset-0 transition-transform duration-150 ease-out"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: "50% 50%",
              }}
            >
              <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:radial-gradient(circle_at_center,rgba(255,255,255,0.04)_1px,transparent_1px)] [background-size:24px_24px]" />
              {positioned.length === 0 && !loading ? (
                <div className={cn("flex h-full items-center justify-center text-sm text-zinc-500", liveHeight)}>
                  No holder bubble data yet.
                </div>
              ) : (
                positioned.map((holder) => (
                  <div
                    key={holder.address}
                    title={`${holder.label} · ${holder.percent.toFixed(2)}%`}
                    className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-white/10 text-center transition-all duration-700 ease-out"
                    style={{
                      left: `${holder.x}%`,
                      top: `${holder.y}%`,
                      width: holder.size,
                      height: holder.size,
                      zIndex: holder.z,
                      filter: `blur(${Math.max(0, (120 - holder.size) / 40)}px)`,
                      background: `radial-gradient(circle at 28% 28%, ${HOLDER_CATEGORY_COLORS[holder.category]}aa, ${HOLDER_CATEGORY_COLORS[holder.category]}22 72%)`,
                      boxShadow: `0 0 28px ${HOLDER_CATEGORY_COLORS[holder.category]}44 inset, 0 10px 30px rgba(0,0,0,0.45), 0 0 18px ${HOLDER_CATEGORY_COLORS[holder.category]}33`,
                      animation: "bubble-float 6s ease-in-out infinite",
                      animationDelay: `${(holder.z % 5) * 0.35}s`,
                    }}
                  >
                    <span
                      className={cn("font-semibold leading-none drop-shadow", corner ? "text-[8px]" : "text-[10px]")}
                      style={{ color: HOLDER_CATEGORY_COLORS[holder.category] }}
                    >
                      {holder.percent.toFixed(1)}%
                    </span>
                  </div>
                ))
              )}
            </div>
            {zoomable && !corner && !fill && (
              <p className="pointer-events-none absolute bottom-1 right-2 text-[9px] text-zinc-600">
                Drag to pan · scroll to zoom
              </p>
            )}
          </div>

          <style jsx global>{`
            @keyframes bubble-float {
              0%,
              100% {
                transform: translate(-50%, -50%) scale(1);
              }
              50% {
                transform: translate(-50%, calc(-50% - 4px)) scale(1.03);
              }
            }
          `}</style>
        </>
      )}
      </div>

      {!compact && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(HOLDER_CATEGORY_LABELS).map(([key, label]) => (
            <span
              key={key}
              className="inline-flex items-center gap-1.5 rounded-full border border-purple-900/30 px-2.5 py-1 text-[10px] text-zinc-400"
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: HOLDER_CATEGORY_COLORS[key as DemoHolder["category"]] }}
              />
              {label}
            </span>
          ))}
        </div>
      )}

      {!compact && view === "live" && (
        <div className="grid gap-2 sm:grid-cols-2">
          {holders.slice(0, 6).map((holder) => (
            <div
              key={holder.address}
              className="flex items-center justify-between rounded-lg border border-purple-900/20 bg-zinc-900/30 px-3 py-2 text-xs"
            >
              <div>
                <p className="font-medium text-zinc-200">{holder.label}</p>
                <p className="text-zinc-600">{shortenAddress(holder.address, 4)}</p>
              </div>
              <p style={{ color: HOLDER_CATEGORY_COLORS[holder.category] }}>
                {holder.percent.toFixed(1)}%
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

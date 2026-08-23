"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Minus, Plus, RefreshCw } from "lucide-react";
import { DEMO_MINT } from "@/lib/demo/demo-coin";
import { clusterColor } from "@/lib/insightx/clusters";
import {
  getInsightXAtlasEmbedUrl,
  getInsightXAtlasExternalUrl,
} from "@/lib/insightx/embed";
import type { InsightXClustersResponse } from "@/lib/insightx/types";
import { cn } from "@/lib/utils";

interface InsightXBubbleMapProps {
  mint: string;
  refreshKey?: number;
  compact?: boolean;
  corner?: boolean;
  fill?: boolean;
}

const HAS_EMBED_ID = Boolean(process.env.NEXT_PUBLIC_INSIGHTX_EMBED_ID?.trim());

export function InsightXBubbleMap({
  mint,
  refreshKey = 0,
  compact = false,
  corner = false,
  fill = false,
}: InsightXBubbleMapProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const panSession = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(
    null,
  );
  const [payload, setPayload] = useState<InsightXClustersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [panning, setPanning] = useState(false);
  const [iframeFailed, setIframeFailed] = useState(false);

  const isDemo = mint === DEMO_MINT || mint.startsWith("DEMO");
  const useIframe = HAS_EMBED_ID && !iframeFailed;
  const embedUrl = useMemo(
    () => getInsightXAtlasEmbedUrl(mint, { compact: compact || fill || corner, refreshKey }),
    [mint, compact, corner, fill, refreshKey],
  );
  const externalUrl = useMemo(() => getInsightXAtlasExternalUrl(mint), [mint]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/insightx/clusters/${encodeURIComponent(mint)}`);
      const json = (await response.json()) as InsightXClustersResponse & { error?: string };
      if (!response.ok) throw new Error(json.error ?? "Failed to load InsightX clusters");
      setPayload(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "InsightX unavailable");
      setPayload(null);
    } finally {
      setLoading(false);
    }
  }, [mint]);

  useEffect(() => {
    if (!useIframe) load();
  }, [load, refreshKey, useIframe]);

  const positioned = useMemo(() => {
    const clusters = payload?.data.clusters ?? [];
    return clusters.map((cluster, index) => {
      const angle = (index / Math.max(clusters.length, 1)) * Math.PI * 2;
      const radius = 22 + index * 7;
      const size = Math.max(
        fill ? 36 : corner ? 28 : compact ? 44 : 56,
        Math.sqrt(cluster.pct) * (fill ? 34 : corner ? 24 : 42),
      );
      return {
        id: `${cluster.cluster_addresses[0]?.address ?? index}`,
        pct: cluster.pct,
        tags: cluster.tags,
        size,
        x: 50 + Math.cos(angle) * radius,
        y: 50 + Math.sin(angle) * radius,
        z: Math.round(size),
      };
    });
  }, [compact, corner, fill, payload?.data.clusters]);

  const clampZoom = useCallback((value: number) => Math.min(2.5, Math.max(0.45, value)), []);

  useEffect(() => {
    if (useIframe) return;
    const node = canvasRef.current;
    if (!node) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const delta = event.deltaY > 0 ? -0.12 : 0.12;
      setZoom((value) => clampZoom(Number((value + delta).toFixed(2))));
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [clampZoom, useIframe]);

  const onCanvasPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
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

  const footer = (compact || fill || corner) && (
    <div className="flex shrink-0 items-center justify-between gap-2 px-0.5">
      <p className="truncate text-[9px] text-zinc-600">
        {useIframe
          ? "InsightX Atlas Live"
          : isDemo
            ? "InsightX clusters · demo data"
            : payload?.source === "insightx"
              ? "InsightX clusters"
              : "InsightX clusters · preview"}
      </p>
      <a
        href={externalUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex shrink-0 items-center gap-0.5 text-[9px] text-violet-400 hover:text-violet-300"
      >
        Open
        <ExternalLink className="h-2.5 w-2.5" />
      </a>
    </div>
  );

  if (useIframe) {
    return (
      <div className={cn("flex h-full min-h-0 flex-col", compact ? "gap-0.5" : "gap-2")}>
        <div
          className={cn(
            "relative min-h-0 flex-1 overflow-hidden rounded-lg border border-purple-900/20 bg-[#06060a]",
            fill || corner ? "h-full" : compact ? "min-h-[160px]" : "min-h-[320px]",
          )}
        >
          <iframe
            key={embedUrl}
            title="InsightX Atlas holder map"
            src={embedUrl}
            allow="clipboard-write"
            className="h-full w-full border-0 bg-[#06060a]"
            onError={() => setIframeFailed(true)}
          />
        </div>
        {footer}
      </div>
    );
  }

  return (
    <div className={cn("flex h-full min-h-0 flex-col", compact ? "gap-0.5" : "gap-2")}>
      {!corner && !fill && (
        <div className="flex shrink-0 items-center justify-end gap-1">
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center rounded-md border border-purple-900/30 px-1.5 py-1 text-zinc-400 hover:text-zinc-200"
            aria-label="Refresh InsightX map"
          >
            <RefreshCw className={cn("h-3 w-3", loading && "animate-spin")} />
          </button>
          <div className="inline-flex items-center rounded-md border border-purple-900/30">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => setZoom((value) => clampZoom(value - 0.15))}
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
              onClick={() => setZoom((value) => clampZoom(value + 0.15))}
              className="rounded-r-md px-1.5 py-1 text-zinc-400 hover:text-zinc-200"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}

      <div
        ref={canvasRef}
        className={cn(
          "relative overflow-hidden rounded-lg border border-purple-900/20 bg-[radial-gradient(ellipse_at_center,rgba(124,58,237,0.16),transparent_60%),#06060a]",
          corner || fill ? "h-full min-h-0 flex-1" : "min-h-0 flex-1",
          panning ? "cursor-grabbing" : "cursor-grab",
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
          {loading && (
            <div className="flex h-full items-center justify-center text-xs text-zinc-500">
              Loading InsightX clusters…
            </div>
          )}
          {!loading && error && (
            <div className="flex h-full items-center justify-center px-3 text-center text-xs text-rose-300/90">
              {error}
            </div>
          )}
          {!loading && !error && positioned.length === 0 && (
            <div className="flex h-full items-center justify-center text-xs text-zinc-500">
              No cluster data yet.
            </div>
          )}
          {!loading &&
            !error &&
            positioned.map((cluster) => {
              const color = clusterColor(cluster.tags);
              return (
                <div
                  key={cluster.id}
                  title={`${cluster.pct.toFixed(2)}% · ${cluster.tags?.join(", ") ?? "cluster"}`}
                  className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 text-center"
                  style={{
                    left: `${cluster.x}%`,
                    top: `${cluster.y}%`,
                    width: cluster.size,
                    height: cluster.size,
                    zIndex: cluster.z,
                    background: `radial-gradient(circle at 28% 28%, ${color}aa, ${color}22 72%)`,
                    boxShadow: `0 0 24px ${color}44 inset, 0 8px 24px rgba(0,0,0,0.45)`,
                  }}
                >
                  <span
                    className={cn("font-semibold leading-none", corner ? "text-[8px]" : "text-[10px]")}
                    style={{ color }}
                  >
                    {cluster.pct.toFixed(1)}%
                  </span>
                </div>
              );
            })}
        </div>
        {!corner && !fill && (
          <p className="pointer-events-none absolute bottom-1 right-2 text-[9px] text-zinc-600">
            InsightX · drag to pan
          </p>
        )}
      </div>
      {footer}
    </div>
  );
}

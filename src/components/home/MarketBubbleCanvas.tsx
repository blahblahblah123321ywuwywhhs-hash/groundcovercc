"use client";

import Image from "next/image";
import type { ArtistBubbleFilter } from "@/lib/bubbles/filters";
import { artistBubbleCaption } from "@/lib/bubbles/filters";
import type { BubbleNode } from "@/lib/bubbles/layout";
import {
  computeBubbleOutlinePath,
  computeBubbleVisualCenter,
} from "@/lib/bubbles/soft-body";
import {
  ARTIST_HIGHLIGHT_RING,
  ARTIST_RING,
  ARTIST_GLOW,
  ARTIST_HIGHLIGHT_GLOW,
} from "@/lib/bubbles/theme";
import { cn, percentColor } from "@/lib/utils";

interface MarketBubbleCanvasProps {
  nodes: BubbleNode[];
  width: number;
  height: number;
  draggedId: string | null;
  artistFilter: ArtistBubbleFilter;
  highlightArtistId: string | null;
  resolveArtistId: (artist: NonNullable<BubbleNode["artist"]>) => string;
}

function artistInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

export function MarketBubbleCanvas({
  nodes,
  width,
  height,
  draggedId,
  artistFilter,
  highlightArtistId,
  resolveArtistId,
}: MarketBubbleCanvasProps) {
  const orderedNodes = [...nodes].sort((a, b) => {
    if (a.id === draggedId) return 1;
    if (b.id === draggedId) return -1;
    return a.r - b.r;
  });

  return (
    <>
      <svg
        className="pointer-events-none absolute inset-0"
        width={width}
        height={height}
        aria-hidden
      >
        <defs>
          {orderedNodes.map((node) => {
            if (node.kind === "artist") {
              return (
                <radialGradient
                  key={`grad-${node.id}`}
                  id={`bubble-grad-${node.id}`}
                  cx="32%"
                  cy="26%"
                  r="68%"
                >
                  <stop offset="0%" stopColor="rgba(212,212,216,0.22)" />
                  <stop offset="68%" stopColor="rgba(39,39,42,0.92)" />
                  <stop offset="100%" stopColor="rgba(24,24,27,0.98)" />
                </radialGradient>
              );
            }

            const positive = node.changePct >= 0;
            return (
              <radialGradient
                key={`grad-${node.id}`}
                id={`bubble-grad-${node.id}`}
                cx="30%"
                cy="28%"
                r="72%"
              >
                <stop
                  offset="0%"
                  stopColor={positive ? "rgba(34,197,94,0.35)" : "rgba(244,63,94,0.32)"}
                />
                <stop
                  offset="72%"
                  stopColor={positive ? "rgba(6,40,20,0.92)" : "rgba(40,8,14,0.92)"}
                />
                <stop
                  offset="100%"
                  stopColor={positive ? "rgba(6,40,20,0.98)" : "rgba(40,8,14,0.98)"}
                />
              </radialGradient>
            );
          })}
        </defs>

        {orderedNodes.map((node) => {
          const path = computeBubbleOutlinePath(node);

          if (node.kind === "artist" && node.artist) {
            const highlighted = highlightArtistId === resolveArtistId(node.artist);
            return (
              <path
                key={`shape-${node.id}`}
                d={path}
                fill={`url(#bubble-grad-${node.id})`}
                stroke={highlighted ? ARTIST_HIGHLIGHT_RING : ARTIST_RING}
                strokeWidth={highlighted ? 1.25 : 0.75}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                style={{
                  filter: highlighted
                    ? `drop-shadow(0 0 14px ${ARTIST_HIGHLIGHT_GLOW})`
                    : `drop-shadow(0 0 10px ${ARTIST_GLOW})`,
                }}
              />
            );
          }

          const positive = node.changePct >= 0;
          const glow = positive ? "rgba(34,197,94,0.45)" : "rgba(244,63,94,0.45)";
          const ring = positive ? "rgba(74,222,128,0.55)" : "rgba(251,113,133,0.55)";

          return (
            <path
              key={`shape-${node.id}`}
              d={path}
              fill={`url(#bubble-grad-${node.id})`}
              stroke={ring}
              strokeWidth={0.75}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              style={{
                filter: `drop-shadow(0 0 12px ${glow})`,
              }}
            />
          );
        })}
      </svg>

      {orderedNodes.map((node) => {
        const isDragging = draggedId === node.id;
        const center = computeBubbleVisualCenter(node);

        if (node.kind === "artist" && node.artist) {
          const artist = node.artist;
          const caption = artistBubbleCaption(artist, artistFilter);
          return (
            <div
              key={`label-${node.id}`}
              className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center text-center will-change-[left,top]"
              style={{
                left: center.x,
                top: center.y,
                zIndex: isDragging ? 40 : 2,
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
            </div>
          );
        }

        const token = node.token;
        if (!token) return null;

        return (
          <div
            key={`label-${node.id}`}
            className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center text-center will-change-[left,top]"
            style={{
              left: center.x,
              top: center.y,
              zIndex: isDragging ? 40 : 2,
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
          </div>
        );
      })}
    </>
  );
}

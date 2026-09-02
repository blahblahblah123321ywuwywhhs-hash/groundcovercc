import type { TokenRow } from "@/lib/types";
import type { SpotifyBrowseArtist } from "@/lib/spotify/browse";
import type { ArtistBubbleFilter } from "@/lib/bubbles/filters";
import { artistBubbleSizeValue } from "@/lib/bubbles/filters";
import { getBubbleChange, radiusFromRange, type BubbleTimeframe } from "./metrics";

export interface BubbleNode {
  id: string;
  kind: "token" | "artist";
  token?: TokenRow;
  artist?: SpotifyBrowseArtist;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  changePct: number;
}

const MIN_RADIUS = 34;
const MAX_RADIUS = 122;

function overlaps(a: BubbleNode, x: number, y: number, r: number, padding = 6): boolean {
  const dx = a.x - x;
  const dy = a.y - y;
  return Math.hypot(dx, dy) < a.r + r + padding;
}

function sizeStats(values: number[]): { min: number; max: number } {
  const positive = values.filter((value) => Number.isFinite(value) && value > 0);
  if (positive.length === 0) return { min: 0, max: 1 };
  return { min: Math.min(...positive), max: Math.max(...positive) };
}

function radiusForValue(value: number, minValue: number, maxValue: number): number {
  return radiusFromRange(value, minValue, maxValue, MIN_RADIUS, MAX_RADIUS);
}

export function packBubbleNodes(
  tokens: TokenRow[],
  width: number,
  height: number,
  sizeValue: (token: TokenRow) => number,
  timeframe: BubbleTimeframe,
): BubbleNode[] {
  if (width <= 0 || height <= 0 || tokens.length === 0) return [];

  const values = tokens.map(sizeValue);
  const { min, max } = sizeStats(values);
  const padding = 12;
  const cx = width / 2;
  const cy = height / 2;

  const sorted = [...tokens].sort((a, b) => sizeValue(b) - sizeValue(a));
  const nodes: BubbleNode[] = [];

  for (const token of sorted) {
    const r = radiusForValue(sizeValue(token), min, max);
    let placed = false;

    for (let attempt = 0; attempt < 800 && !placed; attempt += 1) {
      const angle = attempt * 2.399963;
      const dist = Math.sqrt(attempt) * 8;
      const x = cx + Math.cos(angle) * dist;
      const y = cy + Math.sin(angle) * dist;

      if (x - r < padding || x + r > width - padding || y - r < padding || y + r > height - padding) {
        continue;
      }

      if (nodes.some((node) => overlaps(node, x, y, r))) continue;

      nodes.push({
        id: token.poolAddress,
        kind: "token",
        token,
        x,
        y,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        r,
        changePct: getBubbleChange(token, timeframe),
      });
      placed = true;
    }
  }

  return nodes;
}

export function packArtistBubbleNodes(
  artists: SpotifyBrowseArtist[],
  width: number,
  height: number,
  existing: BubbleNode[],
  sizeBy: ArtistBubbleFilter = "monthlyListeners",
): BubbleNode[] {
  if (width <= 0 || height <= 0 || artists.length === 0) return [];

  const values = artists.map((artist) => artistBubbleSizeValue(artist, sizeBy));
  const { min, max } = sizeStats(values);
  const padding = 12;
  const cx = width / 2;
  const cy = height / 2;
  const nodes: BubbleNode[] = [];

  const sorted = [...artists].sort(
    (a, b) => artistBubbleSizeValue(b, sizeBy) - artistBubbleSizeValue(a, sizeBy),
  );

  for (const artist of sorted) {
    const r = radiusForValue(artistBubbleSizeValue(artist, sizeBy), min, max);
    let placed = false;

    for (let attempt = 0; attempt < 900 && !placed; attempt += 1) {
      const angle = attempt * 2.399963 + Math.PI / 5;
      const dist = Math.sqrt(attempt) * 7;
      const x = cx + Math.cos(angle) * dist;
      const y = cy + Math.sin(angle) * dist;

      if (x - r < padding || x + r > width - padding || y - r < padding || y + r > height - padding) {
        continue;
      }

      const allNodes = [...existing, ...nodes];
      if (allNodes.some((node) => overlaps(node, x, y, r))) continue;

      nodes.push({
        id: `artist-${artist.id}`,
        kind: "artist",
        artist,
        x,
        y,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r,
        changePct: 0,
      });
      placed = true;
    }
  }

  return nodes;
}

export function stepBubblePhysics(nodes: BubbleNode[], width: number, height: number): void {
  const padding = 10;
  const cx = width / 2;
  const cy = height / 2;

  for (const node of nodes) {
    node.vx += (cx - node.x) * 0.00003;
    node.vy += (cy - node.y) * 0.00003;
    node.vx += Math.sin(Date.now() / 1200 + node.r) * 0.002;
    node.vy += Math.cos(Date.now() / 1400 + node.r) * 0.002;
    node.vx *= 0.96;
    node.vy *= 0.96;
    node.x += node.vx;
    node.y += node.vy;

    if (node.x - node.r < padding) {
      node.x = node.r + padding;
      node.vx *= -0.45;
    }
    if (node.x + node.r > width - padding) {
      node.x = width - padding - node.r;
      node.vx *= -0.45;
    }
    if (node.y - node.r < padding) {
      node.y = node.r + padding;
      node.vy *= -0.45;
    }
    if (node.y + node.r > height - padding) {
      node.y = height - padding - node.r;
      node.vy *= -0.45;
    }
  }

  for (let i = 0; i < nodes.length; i += 1) {
    for (let j = i + 1; j < nodes.length; j += 1) {
      const a = nodes[i];
      const b = nodes[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      const minDist = a.r + b.r + 4;
      if (dist >= minDist) continue;

      const overlap = (minDist - dist) / dist;
      const pushX = dx * overlap * 0.5;
      const pushY = dy * overlap * 0.5;
      a.x -= pushX;
      a.y -= pushY;
      b.x += pushX;
      b.y += pushY;
      a.vx -= pushX * 0.02;
      a.vy -= pushY * 0.02;
      b.vx += pushX * 0.02;
      b.vy += pushY * 0.02;
    }
  }
}

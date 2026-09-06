import {
  forceCenter,
  forceCollide,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
} from "d3-force";
import type { TokenRow } from "@/lib/types";
import type { SpotifyBrowseArtist } from "@/lib/spotify/browse";
import type { ArtistBubbleFilter } from "@/lib/bubbles/filters";
import { artistBubbleSizeValue } from "@/lib/bubbles/filters";
import { getBubbleChange, radiusFromRange, type BubbleTimeframe } from "./metrics";
import {
  clearBubbleSpring,
  createBubbleSpringForce,
  createSoftBodyState,
  createWarpRadii,
  startBubbleSpring,
  updateBubbleElasticWarps,
} from "./soft-body";

const simulationDimensions = { width: 0, height: 0 };

export interface BubbleNode {
  id: string;
  kind: "token" | "artist";
  token?: TokenRow;
  artist?: SpotifyBrowseArtist;
  x: number;
  y: number;
  vx: number;
  vy: number;
  fx?: number | null;
  fy?: number | null;
  r: number;
  changePct: number;
  anchorX?: number;
  anchorY?: number;
  springStrength: number;
  springElapsed?: number;
  warpRadii: Float32Array;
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
        ...createSoftBodyState(),
        warpRadii: createWarpRadii(r),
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
        ...createSoftBodyState(),
        warpRadii: createWarpRadii(r),
      });
      placed = true;
    }
  }

  return nodes;
}

const BOUNDARY_PADDING = 10;

/** Push overlapping bubbles apart so they don't phase through each other. */
function resolveBubbleOverlaps(nodes: BubbleNode[], width: number, height: number): void {
  for (let pass = 0; pass < 4; pass += 1) {
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const a = nodes[i]!;
        const b = nodes[j]!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const minDist = a.r + b.r + 3;
        if (dist >= minDist) continue;

        const overlap = (minDist - dist) / 2;
        const nx = dx / dist;
        const ny = dy / dist;
        const aPinned = a.fx != null;
        const bPinned = b.fy != null;
        const aWeight = aPinned ? 0.08 : 0.5;
        const bWeight = bPinned ? 0.08 : 0.5;
        const total = aWeight + bWeight;

        if (!aPinned || !bPinned) {
          a.x -= nx * overlap * (aWeight / total);
          a.y -= ny * overlap * (aWeight / total);
          b.x += nx * overlap * (bWeight / total);
          b.y += ny * overlap * (bWeight / total);
        }
      }
    }

    for (const node of nodes) {
      const clamped = clampBubbleCenter(node.x, node.y, node.r, width, height);
      node.x = clamped.x;
      node.y = clamped.y;
      if (node.fx != null) node.fx = clamped.x;
      if (node.fy != null) node.fy = clamped.y;
    }
  }
}

export function clampBubbleCenter(
  x: number,
  y: number,
  r: number,
  width: number,
  height: number,
): { x: number; y: number } {
  return {
    x: Math.max(BOUNDARY_PADDING + r, Math.min(width - BOUNDARY_PADDING - r, x)),
    y: Math.max(BOUNDARY_PADDING + r, Math.min(height - BOUNDARY_PADDING - r, y)),
  };
}

function clampBubbleBounds(nodes: BubbleNode[], width: number, height: number): void {
  for (const node of nodes) {
    const clamped = clampBubbleCenter(node.x, node.y, node.r, width, height);
    node.x = clamped.x;
    node.y = clamped.y;
    if (node.fx != null) node.fx = clamped.x;
    if (node.fy != null) node.fy = clamped.y;
  }
}

export function findBubbleAtPoint(
  nodes: BubbleNode[],
  x: number,
  y: number,
): BubbleNode | null {
  for (let index = nodes.length - 1; index >= 0; index -= 1) {
    const node = nodes[index]!;
    const dx = x - node.x;
    const dy = y - node.y;
    if (Math.hypot(dx, dy) <= node.r) return node;
  }
  return null;
}

export function pinBubbleForDrag(
  node: BubbleNode,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  clearBubbleSpring(node);
  const clamped = clampBubbleCenter(x, y, node.r, width, height);
  node.fx = clamped.x;
  node.fy = clamped.y;
  node.x = clamped.x;
  node.y = clamped.y;
  node.vx = 0;
  node.vy = 0;
}

export function releaseBubbleFromDrag(
  node: BubbleNode,
  anchorX: number,
  anchorY: number,
  width: number,
  height: number,
): void {
  startBubbleSpring(node, anchorX, anchorY, width / 2, height / 2);
}

export type BubbleForceSimulation = Simulation<BubbleNode, undefined>;

export function createBubbleForceSimulation(
  nodes: BubbleNode[],
  width: number,
  height: number,
): BubbleForceSimulation {
  simulationDimensions.width = width;
  simulationDimensions.height = height;
  const cx = width / 2;
  const cy = height / 2;

  return forceSimulation(nodes)
    .force(
      "collide",
      forceCollide<BubbleNode>()
        .radius((d) => d.r + 4)
        .strength(1)
        .iterations(8),
    )
    .force("center", forceCenter(cx, cy).strength(0.04))
    .force("x", forceX(cx).strength(0.018))
    .force("y", forceY(cy).strength(0.018))
    .force("spring", createBubbleSpringForce(simulationDimensions))
    .velocityDecay(0.38)
    .alphaMin(0.014)
    .alphaTarget(0.028);
}

export function configureBubbleForceSimulation(
  simulation: BubbleForceSimulation,
  width: number,
  height: number,
): void {
  simulationDimensions.width = width;
  simulationDimensions.height = height;
  const cx = width / 2;
  const cy = height / 2;
  simulation.force("center", forceCenter(cx, cy).strength(0.045));
  simulation.force("x", forceX(cx).strength(0.022));
  simulation.force("y", forceY(cy).strength(0.022));
}

export function setBubbleForceNodes(
  simulation: BubbleForceSimulation,
  nodes: BubbleNode[],
  width: number,
  height: number,
): void {
  configureBubbleForceSimulation(simulation, width, height);
  simulation.nodes(nodes);
  simulation.alpha(0.65).restart();
}

export function tickBubbleForceSimulation(
  simulation: BubbleForceSimulation,
  width: number,
  height: number,
): void {
  simulation.tick();
  resolveBubbleOverlaps(simulation.nodes(), width, height);
  clampBubbleBounds(simulation.nodes(), width, height);
  updateBubbleElasticWarps(simulation.nodes(), width, height);
}

/** @deprecated Use createBubbleForceSimulation + tickBubbleForceSimulation */
export function stepBubblePhysics(nodes: BubbleNode[], width: number, height: number): void {
  const simulation = createBubbleForceSimulation(nodes, width, height);
  tickBubbleForceSimulation(simulation, width, height);
  simulation.stop();
}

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
import { resolveRectPlayfield, type BubblePlayfield } from "./playfield";

let simulationField: BubblePlayfield = resolveRectPlayfield(0, 0);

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
  warpPhase?: number;
  warpDrift?: number;
  warpNoise?: number;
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

export function resolveBubblePlayfield(
  canvasWidth: number,
  canvasHeight: number,
): BubblePlayfield {
  return resolveRectPlayfield(canvasWidth, canvasHeight);
}

export function packBubbleNodes(
  tokens: TokenRow[],
  width: number,
  height: number,
  sizeValue: (token: TokenRow) => number,
  timeframe: BubbleTimeframe,
): BubbleNode[] {
  const field = resolveBubblePlayfield(width, height);
  if (field.width <= 0 || field.height <= 0 || tokens.length === 0) return [];

  const values = tokens.map(sizeValue);
  const { min, max } = sizeStats(values);
  const cx = field.centerX;
  const cy = field.centerY;

  const sorted = [...tokens].sort((a, b) => sizeValue(b) - sizeValue(a));
  const nodes: BubbleNode[] = [];

  for (const token of sorted) {
    const r = radiusForValue(sizeValue(token), min, max);
    const padding = edgeInset(r);
    let placed = false;

    for (let attempt = 0; attempt < 800 && !placed; attempt += 1) {
      const angle = attempt * 2.399963;
      const dist = Math.sqrt(attempt) * 8;
      const x = cx + Math.cos(angle) * dist;
      const y = cy + Math.sin(angle) * dist;

      if (
        x - r < field.left + padding ||
        x + r > field.right - padding ||
        y - r < field.top + padding ||
        y + r > field.bottom - padding
      ) {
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
  const field = resolveBubblePlayfield(width, height);
  if (field.width <= 0 || field.height <= 0 || artists.length === 0) return [];

  const values = artists.map((artist) => artistBubbleSizeValue(artist, sizeBy));
  const { min, max } = sizeStats(values);
  const cx = field.centerX;
  const cy = field.centerY;
  const nodes: BubbleNode[] = [];

  const sorted = [...artists].sort(
    (a, b) => artistBubbleSizeValue(b, sizeBy) - artistBubbleSizeValue(a, sizeBy),
  );

  for (const artist of sorted) {
    const r = radiusForValue(artistBubbleSizeValue(artist, sizeBy), min, max);
    const padding = edgeInset(r);
    let placed = false;

    for (let attempt = 0; attempt < 900 && !placed; attempt += 1) {
      const angle = attempt * 2.399963 + Math.PI / 5;
      const dist = Math.sqrt(attempt) * 7;
      const x = cx + Math.cos(angle) * dist;
      const y = cy + Math.sin(angle) * dist;

      if (
        x - r < field.left + padding ||
        x + r > field.right - padding ||
        y - r < field.top + padding ||
        y + r > field.bottom - padding
      ) {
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

const SURFACE_GAP = 5;

/** Bubble center inset — body meets the hard rect; stroke clips at the canvas edge. */
function edgeInset(r: number): number {
  return r;
}

/** Push overlapping bubbles apart — solid boundaries, zero penetration. */
function resolveBubbleOverlaps(nodes: BubbleNode[], field: BubblePlayfield): void {
  for (let pass = 0; pass < 10; pass += 1) {
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const a = nodes[i]!;
        const b = nodes[j]!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const minDist = a.r + b.r + SURFACE_GAP;
        if (dist >= minDist) continue;

        const overlap = minDist - dist;
        const nx = dx / dist;
        const ny = dy / dist;
        const aPinned = a.fx != null && a.fy != null;
        const bPinned = b.fx != null && b.fy != null;
        const aWeight = aPinned ? 0.04 : 0.5;
        const bWeight = bPinned ? 0.04 : 0.5;
        const total = aWeight + bWeight;
        const push = overlap * 0.52;

        if (!aPinned) {
          a.x -= nx * push * (aWeight / total);
          a.y -= ny * push * (aWeight / total);
          a.vx -= nx * overlap * 0.035;
          a.vy -= ny * overlap * 0.035;
        }
        if (!bPinned) {
          b.x += nx * push * (bWeight / total);
          b.y += ny * push * (bWeight / total);
          b.vx += nx * overlap * 0.035;
          b.vy += ny * overlap * 0.035;
        }

        if (aPinned && !bPinned) {
          b.x += nx * overlap;
          b.y += ny * overlap;
        } else if (bPinned && !aPinned) {
          a.x -= nx * overlap;
          a.y -= ny * overlap;
        }
      }
    }

    for (const node of nodes) {
      if (node.fx != null && node.fy != null) continue;
      if ((node.springStrength ?? 0) > 0) continue;
      const clamped = clampBubbleCenter(node.x, node.y, node.r, field);
      node.x = clamped.x;
      node.y = clamped.y;
    }
  }
}

export function clampBubbleCenter(
  x: number,
  y: number,
  r: number,
  field: BubblePlayfield,
): { x: number; y: number } {
  const inset = edgeInset(r);
  return {
    x: Math.max(field.left + inset, Math.min(field.right - inset, x)),
    y: Math.max(field.top + inset, Math.min(field.bottom - inset, y)),
  };
}

function clampBubbleBounds(nodes: BubbleNode[], field: BubblePlayfield): void {
  for (const node of nodes) {
    if (node.fx != null && node.fy != null) continue;
    if ((node.springStrength ?? 0) > 0) continue;
    const clamped = clampBubbleCenter(node.x, node.y, node.r, field);
    node.x = clamped.x;
    node.y = clamped.y;
  }
}

function pushBubbleOffWalls(node: BubbleNode, field: BubblePlayfield): void {
  const inset = edgeInset(node.r);
  const minX = field.left + inset;
  const maxX = field.right - inset;
  const minY = field.top + inset;
  const maxY = field.bottom - inset;

  if (node.x < minX) {
    node.x = minX;
    node.vx = Math.abs(node.vx) * 0.35;
  } else if (node.x > maxX) {
    node.x = maxX;
    node.vx = -Math.abs(node.vx) * 0.35;
  }

  if (node.y < minY) {
    node.y = minY;
    node.vy = Math.abs(node.vy) * 0.35;
  } else if (node.y > maxY) {
    node.y = maxY;
    node.vy = -Math.abs(node.vy) * 0.35;
  }
}

function hitRadiusAtPoint(node: BubbleNode, dx: number, dy: number): number {
  const radii = node.warpRadii;
  if (!radii || radii.length === 0) return node.r;

  const angle = Math.atan2(dy, dx);
  const count = radii.length;
  const sample = ((angle / (Math.PI * 2)) * count + count) % count;
  const index = Math.floor(sample);
  const next = (index + 1) % count;
  const t = sample - index;
  const r0 = radii[index] ?? node.r;
  const r1 = radii[next] ?? node.r;
  return r0 + (r1 - r0) * t;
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
    const dist = Math.hypot(dx, dy);
    if (dist <= hitRadiusAtPoint(node, dx, dy)) return node;
  }
  return null;
}

export function pinBubbleForDrag(node: BubbleNode, x: number, y: number): void {
  clearBubbleSpring(node);
  node.fx = x;
  node.fy = y;
  node.x = x;
  node.y = y;
  node.vx = 0;
  node.vy = 0;
}

export function releaseBubbleFromDrag(node: BubbleNode, field: BubblePlayfield): void {
  startBubbleSpring(node, node.x, node.y, field.centerX, field.centerY);
}

export type BubbleForceSimulation = Simulation<BubbleNode, undefined>;

export function createBubbleForceSimulation(
  nodes: BubbleNode[],
  width: number,
  height: number,
): BubbleForceSimulation {
  simulationField = resolveBubblePlayfield(width, height);
  const cx = simulationField.centerX;
  const cy = simulationField.centerY;

  return forceSimulation(nodes)
    .force(
      "collide",
      forceCollide<BubbleNode>()
        .radius((d) => d.r + SURFACE_GAP + 2)
        .strength(1)
        .iterations(14),
    )
    .force("center", forceCenter(cx, cy).strength(0.035))
    .force("x", forceX(cx).strength(0.016))
    .force("y", forceY(cy).strength(0.016))
    .force("spring", createBubbleSpringForce(simulationField))
    .velocityDecay(0.34)
    .alphaMin(0.014)
    .alphaTarget(0.028);
}

export function configureBubbleForceSimulation(
  simulation: BubbleForceSimulation,
  width: number,
  height: number,
): void {
  simulationField = resolveBubblePlayfield(width, height);
  const cx = simulationField.centerX;
  const cy = simulationField.centerY;
  simulation.force("center", forceCenter(cx, cy).strength(0.045));
  simulation.force("x", forceX(cx).strength(0.022));
  simulation.force("y", forceY(cy).strength(0.022));
  simulation.force("spring", createBubbleSpringForce(simulationField));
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
  const field = resolveBubblePlayfield(width, height);
  simulationField = field;
  simulation.tick();

  const nodes = simulation.nodes();
  for (const node of nodes) {
    if (node.fx == null && node.fy == null) {
      pushBubbleOffWalls(node, field);
    }
  }

  resolveBubbleOverlaps(nodes, field);
  clampBubbleBounds(nodes, field);
  updateBubbleElasticWarps(nodes, field);
  resolveBubbleOverlaps(nodes, field);
}

/** @deprecated Use createBubbleForceSimulation + tickBubbleForceSimulation */
export function stepBubblePhysics(nodes: BubbleNode[], width: number, height: number): void {
  const simulation = createBubbleForceSimulation(nodes, width, height);
  tickBubbleForceSimulation(simulation, width, height);
  simulation.stop();
}

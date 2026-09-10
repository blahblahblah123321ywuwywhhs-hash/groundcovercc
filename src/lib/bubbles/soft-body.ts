import type { BubbleNode } from "@/lib/bubbles/layout";
import type { BubblePlayfield } from "@/lib/bubbles/playfield";

export const WARP_RADIUS_SAMPLES = 96;
export const MAX_RADIUS_RATIO = 1.12;
export const BUBBLE_RENDER_EDGE_PAD = 2;
const CONTACT_RANGE = 12;
const SURFACE_GAP = 4;
const ELASTIC_BLEND = 0.36;
const ELASTIC_BLEND_DRAG = 0.58;
const SPRING_STOP_DIST = 8;
const SPRING_STOP_STRENGTH = 0.03;
const SPRING_DURATION = 0.95;
const SPRING_MAX_SPEED = 72;
const MIN_RADIUS_RATIO = 0.06;

export function createSoftBodyState() {
  return {
    springStrength: 0,
    warpPhase: Math.random() * Math.PI * 2,
    warpDrift: 0.55 + Math.random() * 0.9,
    warpNoise: Math.random() * 100,
  } as const;
}

export function createWarpRadii(radius: number): Float32Array {
  const radii = new Float32Array(WARP_RADIUS_SAMPLES);
  radii.fill(radius);
  return radii;
}

export function clearBubbleSpring(node: BubbleNode): void {
  node.anchorX = undefined;
  node.anchorY = undefined;
  node.springStrength = 0;
  node.springElapsed = 0;
}

export function startBubbleSpring(
  node: BubbleNode,
  anchorX: number,
  anchorY: number,
  centerX: number,
  centerY: number,
): void {
  node.fx = null;
  node.fy = null;
  node.anchorX = anchorX;
  node.anchorY = anchorY;
  node.springStrength = 1;
  node.springElapsed = 0;

  const dx = centerX - node.x;
  const dy = centerY - node.y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = Math.min(SPRING_MAX_SPEED, 8 + dist * 0.12);

  node.vx = (dx / dist) * speed;
  node.vy = (dy / dist) * speed;
}

function wallRadiusAtAngle(
  node: BubbleNode,
  angle: number,
  field: BubblePlayfield,
): number {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  let minDist = Number.POSITIVE_INFINITY;

  if (cos > 0.001) minDist = Math.min(minDist, (field.right - node.x) / cos);
  if (cos < -0.001) minDist = Math.min(minDist, (node.x - field.left) / -cos);
  if (sin > 0.001) minDist = Math.min(minDist, (field.bottom - node.y) / sin);
  if (sin < -0.001) minDist = Math.min(minDist, (node.y - field.top) / -sin);

  return minDist;
}

function nearestWallPressure(
  node: BubbleNode,
  field: BubblePlayfield,
): { normalAngle: number; pressure: number } {
  const distLeft = node.x - field.left;
  const distRight = field.right - node.x;
  const distTop = node.y - field.top;
  const distBottom = field.bottom - node.y;
  const minDist = Math.min(distLeft, distRight, distTop, distBottom);

  let normalAngle = 0;
  if (minDist === distLeft) normalAngle = Math.PI;
  else if (minDist === distRight) normalAngle = 0;
  else if (minDist === distTop) normalAngle = -Math.PI / 2;
  else normalAngle = Math.PI / 2;

  const pressure = Math.min(1, Math.max(0, (node.r - minDist + 6) / (node.r * 0.72)));
  return { normalAngle, pressure };
}

function rayCircleLimit(
  node: BubbleNode,
  angle: number,
  other: BubbleNode,
  gap: number,
): number {
  const ox = other.x - node.x;
  const oy = other.y - node.y;
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  const projection = ox * ux + oy * uy;
  if (projection <= gap) return Number.POSITIVE_INFINITY;

  const distSq = ox * ox + oy * oy;
  const discriminant = projection * projection - distSq + other.r * other.r;
  if (discriminant < 0) return Number.POSITIVE_INFINITY;

  return projection - Math.sqrt(discriminant) - gap;
}

function neighborSurfaceLimit(
  node: BubbleNode,
  angle: number,
  nodes: BubbleNode[],
  gap: number,
): number {
  let limit = Number.POSITIVE_INFINITY;

  for (const other of nodes) {
    if (other.id === node.id) continue;
    limit = Math.min(limit, rayCircleLimit(node, angle, other, gap));
  }

  return limit;
}

function targetRadiusAtAngle(
  node: BubbleNode,
  angle: number,
  nodes: BubbleNode[],
  field: BubblePlayfield,
): number {
  let squash = 0;
  let bulgeX = 0;
  let bulgeY = 0;
  let contactPressure = 0;

  for (const other of nodes) {
    if (other.id === node.id) continue;

    const dx = other.x - node.x;
    const dy = other.y - node.y;
    const dist = Math.hypot(dx, dy) || 0.001;
    const sumR = node.r + other.r + SURFACE_GAP;
    if (dist >= sumR + CONTACT_RANGE) continue;

    const overlap = Math.max(0, sumR - dist);
    const pressure = Math.min(1, overlap / (sumR * 0.38));
    contactPressure = Math.max(contactPressure, pressure);
    const otherAngle = Math.atan2(dy, dx);
    const alignment = Math.cos(angle - otherAngle);

    if (alignment > 0.05) {
      squash = Math.max(squash, pressure * alignment ** 1.35 * 0.42);
    } else if (alignment < -0.15) {
      const away = -alignment;
      bulgeX += (-dx / dist) * pressure * away ** 1.2;
      bulgeY += (-dy / dist) * pressure * away ** 1.2;
    }
  }

  const wallDist = wallRadiusAtAngle(node, angle, field);
  const wallCap = Math.max(0.35, wallDist + BUBBLE_RENDER_EDGE_PAD);
  const wallInfo = nearestWallPressure(node, field);

  if (wallInfo.pressure > 0.01) {
    const facingWall = Math.max(0, Math.cos(angle - wallInfo.normalAngle));
    if (facingWall > 0.02) {
      const flatness = facingWall ** 2.4;
      squash = Math.max(squash, wallInfo.pressure * flatness * 0.98);
      const flatRadius = wallCap * flatness + node.r * (1 - flatness) * (1 - squash);
      return Math.max(node.r * MIN_RADIUS_RATIO, Math.min(flatRadius, wallCap));
    }

    const awayFromWall = Math.max(0, -Math.cos(angle - wallInfo.normalAngle));
    if (awayFromWall > 0.35 && wallInfo.pressure > 0.12) {
      const bulge = (awayFromWall - 0.35) * wallInfo.pressure * 0.1;
      return Math.min(
        node.r * MAX_RADIUS_RATIO,
        Math.max(node.r * MIN_RADIUS_RATIO, node.r * (1 - squash) + node.r * bulge),
      );
    }
  }

  const bulgeMag = Math.hypot(bulgeX, bulgeY);
  let bulgeBoost = 0;
  if (bulgeMag > 0.001 && contactPressure > 0.08) {
    const bulgeAngle = Math.atan2(bulgeY, bulgeX);
    bulgeBoost = bulgeMag * 0.28 * Math.max(0, Math.cos(angle - bulgeAngle) ** 1.4);
  }

  let radius = node.r * (1 - squash) + node.r * bulgeBoost;
  radius = Math.max(node.r * MIN_RADIUS_RATIO, Math.min(node.r * MAX_RADIUS_RATIO, radius));

  const neighborLimit = neighborSurfaceLimit(node, angle, nodes, SURFACE_GAP);
  if (Number.isFinite(neighborLimit)) {
    radius = Math.min(radius, neighborLimit);
  }

  return Math.max(node.r * MIN_RADIUS_RATIO, Math.min(radius, wallCap));
}

function smoothRadiiInPlace(radii: Float32Array, passes = 4): void {
  const count = radii.length;
  const scratch = new Float32Array(count);

  for (let pass = 0; pass < passes; pass += 1) {
    for (let index = 0; index < count; index += 1) {
      const prev = radii[(index - 1 + count) % count]!;
      const curr = radii[index]!;
      const next = radii[(index + 1) % count]!;
      const prev2 = radii[(index - 2 + count) % count]!;
      const next2 = radii[(index + 2) % count]!;
      scratch[index] = prev2 * 0.06 + prev * 0.16 + curr * 0.56 + next * 0.16 + next2 * 0.06;
    }
    radii.set(scratch);
  }
}

function smoothClosedBezierPath(points: Array<{ x: number; y: number }>): string {
  const count = points.length;
  if (count < 3) return "";

  let path = `M ${points[0]!.x.toFixed(2)} ${points[0]!.y.toFixed(2)}`;
  for (let index = 0; index < count; index += 1) {
    const previous = points[(index - 1 + count) % count]!;
    const current = points[index]!;
    const next = points[(index + 1) % count]!;
    const afterNext = points[(index + 2) % count]!;
    const cp1x = current.x + (next.x - previous.x) / 6;
    const cp1y = current.y + (next.y - previous.y) / 6;
    const cp2x = next.x - (afterNext.x - current.x) / 6;
    const cp2y = next.y - (afterNext.y - current.y) / 6;
    path += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${next.x.toFixed(2)} ${next.y.toFixed(2)}`;
  }

  return `${path} Z`;
}

function outlinePointsFromRadii(node: BubbleNode, radii: Float32Array): Array<{ x: number; y: number }> {
  const points: Array<{ x: number; y: number }> = [];
  const count = radii.length;
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2;
    const radius = radii[index] ?? node.r;
    points.push({
      x: node.x + Math.cos(angle) * radius,
      y: node.y + Math.sin(angle) * radius,
    });
  }
  return points;
}

function organicFlowOffset(
  node: BubbleNode,
  angle: number,
  sampleIndex: number,
  time: number,
  contactPressure: number,
  wallPressure: number,
): number {
  if (wallPressure > 0.2) return 0;

  const phase = node.warpPhase ?? 0;
  const drift = node.warpDrift ?? 0.8;
  const noise = node.warpNoise ?? 0;
  const wobble =
    Math.sin(angle * 2.6 + phase + time * drift * 0.62 + noise * 0.01) * 0.018 +
    Math.sin(angle * 4.1 - phase * 1.35 + time * 0.34 + sampleIndex * 0.09) * 0.01 +
    Math.cos(angle * 6.4 + phase * 0.7 - time * 0.21 + noise * 0.017) * 0.006;
  const pressureBoost = 0.35 + Math.min(1, contactPressure) * 0.65;
  return node.r * wobble * pressureBoost;
}

function contactPressureAtAngle(node: BubbleNode, angle: number, nodes: BubbleNode[]): number {
  let contactPressure = 0;

  for (const other of nodes) {
    if (other.id === node.id) continue;
    const dx = other.x - node.x;
    const dy = other.y - node.y;
    const dist = Math.hypot(dx, dy) || 0.001;
    const sumR = node.r + other.r + SURFACE_GAP;
    if (dist >= sumR + CONTACT_RANGE) continue;
    const overlap = Math.max(0, sumR - dist);
    const pressure = Math.min(1, overlap / (sumR * 0.38));
    const alignment = Math.cos(angle - Math.atan2(dy, dx));
    if (alignment > -0.05) {
      contactPressure = Math.max(contactPressure, pressure * Math.max(0.15, alignment));
    }
  }

  return contactPressure;
}

export function updateBubbleElasticWarps(
  nodes: BubbleNode[],
  field: BubblePlayfield,
): void {
  const anyDragged = nodes.some((node) => node.fx != null);
  const blend = anyDragged ? ELASTIC_BLEND_DRAG : ELASTIC_BLEND;
  const time =
    typeof performance !== "undefined" ? performance.now() * 0.001 : Date.now() * 0.001;

  for (const node of nodes) {
    if (!node.warpRadii || node.warpRadii.length !== WARP_RADIUS_SAMPLES) {
      node.warpRadii = createWarpRadii(node.r);
    }

    const dragBlend = node.fx != null ? ELASTIC_BLEND_DRAG : blend;
    const smoothingPasses = 2 + Math.floor((node.warpNoise ?? 0) % 3);
    const wallInfo = nearestWallPressure(node, field);

    for (let index = 0; index < WARP_RADIUS_SAMPLES; index += 1) {
      const angle = (index / WARP_RADIUS_SAMPLES) * Math.PI * 2;
      let target = targetRadiusAtAngle(node, angle, nodes, field);
      const pressure = contactPressureAtAngle(node, angle, nodes);
      target += organicFlowOffset(node, angle, index, time, pressure, wallInfo.pressure);

      const current = node.warpRadii[index] ?? node.r;
      const sampleBlend =
        dragBlend * (0.9 + (((index * 5 + (node.warpPhase ?? 0) * 40) % 20) / 100));
      node.warpRadii[index] = current + (target - current) * sampleBlend;
    }

    smoothRadiiInPlace(node.warpRadii, wallInfo.pressure > 0.15 ? 2 : smoothingPasses);
  }
}

export function computeBubbleVisualCenter(node: BubbleNode): { x: number; y: number } {
  const radii = node.warpRadii;
  if (!radii || radii.length === 0) return { x: node.x, y: node.y };

  let offsetX = 0;
  let offsetY = 0;
  const count = radii.length;
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2;
    const radius = radii[index] ?? node.r;
    offsetX += Math.cos(angle) * radius;
    offsetY += Math.sin(angle) * radius;
  }

  return {
    x: node.x + offsetX / count,
    y: node.y + offsetY / count,
  };
}

export function computeBubbleOutlinePath(node: BubbleNode): string {
  const radii = node.warpRadii;
  if (!radii || radii.length === 0) {
    return smoothClosedBezierPath(outlinePointsFromRadii(node, createWarpRadii(node.r)));
  }

  return smoothClosedBezierPath(outlinePointsFromRadii(node, radii));
}

export function isBubbleWarped(node: BubbleNode): boolean {
  if (node.fx != null || !node.warpRadii) return false;

  for (let index = 0; index < node.warpRadii.length; index += 12) {
    const radius = node.warpRadii[index] ?? node.r;
    if (Math.abs(radius - node.r) > 0.8) return true;
  }

  return false;
}

function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}

export function createBubbleSpringForce(field: BubblePlayfield) {
  let nodes: BubbleNode[] = [];

  function force(alpha: number) {
    for (const node of nodes) {
      if (!node.springStrength || node.anchorX == null || node.anchorY == null) continue;

      node.springElapsed = (node.springElapsed ?? 0) + 0.018;
      const progress = Math.min(1, node.springElapsed / SPRING_DURATION);
      const eased = easeOutCubic(progress);

      const dx = field.centerX - node.x;
      const dy = field.centerY - node.y;
      const dist = Math.hypot(dx, dy);

      if (progress >= 1 && dist < SPRING_STOP_DIST) {
        clearBubbleSpring(node);
        continue;
      }

      const distanceBoost = Math.min(2.8, 1 + dist / 280);
      const pull =
        (0.11 * distanceBoost * (1 - eased * 0.35) + 0.018) *
        node.springStrength *
        Math.max(alpha, 0.35);
      node.vx += dx * pull;
      node.vy += dy * pull;

      const drag = 0.008 + eased * 0.04;
      node.vx *= 1 - drag;
      node.vy *= 1 - drag;
    }
  }

  force.initialize = (nextNodes: BubbleNode[]) => {
    nodes = nextNodes;
  };

  return force;
}

export function hasActiveBubbleMotion(nodes: BubbleNode[]): boolean {
  return nodes.some(
    (node) =>
      (node.springStrength ?? 0) > SPRING_STOP_STRENGTH ||
      Math.hypot(node.vx, node.vy) > 0.2 ||
      isBubbleWarped(node),
  );
}

import type { BubbleNode } from "@/lib/bubbles/layout";

/** Angular samples for elastic warp; doubled twice via Chaikin → 1024 outline points. */
export const WARP_RADIUS_SAMPLES = 256;
const CHAIKIN_PASSES = 2;
const CONTACT_PAD = 6;
const WALL_PAD = 10;
const ELASTIC_BLEND = 0.16;
const ELASTIC_BLEND_DRAG = 0.28;
const SPRING_STOP_DIST = 4;
const SPRING_STOP_STRENGTH = 0.035;

export function createSoftBodyState() {
  return {
    springStrength: 0,
  } as const;
}

export function createWarpRadii(radius: number): Float32Array {
  const radii = new Float32Array(WARP_RADIUS_SAMPLES);
  radii.fill(radius);
  return radii;
}

export function resetBubbleWarpRadii(node: BubbleNode): void {
  if (!node.warpRadii || node.warpRadii.length !== WARP_RADIUS_SAMPLES) {
    node.warpRadii = createWarpRadii(node.r);
    return;
  }
  node.warpRadii.fill(node.r);
}

export function clearBubbleSpring(node: BubbleNode): void {
  node.anchorX = undefined;
  node.anchorY = undefined;
  node.springStrength = 0;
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

  const toAnchorX = anchorX - node.x;
  const toAnchorY = anchorY - node.y;
  const toCenterX = centerX - node.x;
  const toCenterY = centerY - node.y;
  const anchorDist = Math.hypot(toAnchorX, toAnchorY) || 1;
  const centerDist = Math.hypot(toCenterX, toCenterY) || 1;

  node.vx += (toAnchorX / anchorDist) * Math.min(anchorDist * 0.055, 5.5);
  node.vy += (toAnchorY / anchorDist) * Math.min(anchorDist * 0.055, 5.5);
  node.vx += (toCenterX / centerDist) * 0.8;
  node.vy += (toCenterY / centerDist) * 0.8;
}

function rayToCircleRadius(localAngle: number, dist: number, circleR: number): number | null {
  const cosA = Math.cos(localAngle);
  const b = -2 * dist * cosA;
  const c = dist * dist - circleR * circleR;
  const discriminant = b * b - 4 * c;
  if (discriminant < 0) return null;

  const sqrtD = Math.sqrt(discriminant);
  const t1 = (-b - sqrtD) / 2;
  const t2 = (-b + sqrtD) / 2;
  const hits = [t1, t2].filter((value) => value > 0);
  return hits.length > 0 ? Math.min(...hits) : null;
}

function wallRadiusAtAngle(
  node: BubbleNode,
  angle: number,
  width: number,
  height: number,
): number {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  let minDist = Number.POSITIVE_INFINITY;

  if (cos > 0.001) minDist = Math.min(minDist, (width - WALL_PAD - node.x) / cos);
  if (cos < -0.001) minDist = Math.min(minDist, (node.x - WALL_PAD) / -cos);
  if (sin > 0.001) minDist = Math.min(minDist, (height - WALL_PAD - node.y) / sin);
  if (sin < -0.001) minDist = Math.min(minDist, (node.y - WALL_PAD) / -sin);

  return minDist;
}

function targetRadiusAtAngle(
  node: BubbleNode,
  angle: number,
  nodes: BubbleNode[],
  width: number,
  height: number,
): number {
  if (node.fx != null) return node.r;

  let radius = node.r;
  let bulge = 0;

  for (const other of nodes) {
    if (other.id === node.id) continue;

    const dx = other.x - node.x;
    const dy = other.y - node.y;
    const dist = Math.hypot(dx, dy);
    const sumR = node.r + other.r;
    if (dist >= sumR + CONTACT_PAD) continue;

    const otherAngle = Math.atan2(dy, dx);
    const localAngle = Math.atan2(
      Math.sin(angle - otherAngle),
      Math.cos(angle - otherAngle),
    );
    const overlap = Math.max(0, sumR - dist);
    const wrapRadius = rayToCircleRadius(localAngle, dist, other.r);
    const facing = Math.cos(localAngle);

    if (wrapRadius != null && overlap > 0 && facing > -0.35) {
      radius = Math.min(radius, wrapRadius * 0.9995);
    }

    if (facing < 0) {
      bulge = Math.max(
        bulge,
        overlap * 0.82 * (0.35 + 0.65 * Math.min(1, -facing)),
      );
    }
  }

  const wallDist = wallRadiusAtAngle(node, angle, width, height);
  if (wallDist < node.r + CONTACT_PAD) {
    radius = Math.min(radius, wallDist * 0.996);
    if (wallDist < node.r) {
      bulge = Math.max(bulge, (node.r - wallDist) * 0.95);
    }
  }

  radius = Math.max(radius, node.r + bulge);
  return Math.max(node.r * 0.28, Math.min(node.r * 2.15, radius));
}

function chaikinClosed(points: Array<{ x: number; y: number }>, passes: number) {
  let current = points;
  for (let pass = 0; pass < passes; pass += 1) {
    const next: Array<{ x: number; y: number }> = [];
    const count = current.length;
    for (let index = 0; index < count; index += 1) {
      const p0 = current[index]!;
      const p1 = current[(index + 1) % count]!;
      next.push({
        x: p0.x * 0.75 + p1.x * 0.25,
        y: p0.y * 0.75 + p1.y * 0.25,
      });
      next.push({
        x: p0.x * 0.25 + p1.x * 0.75,
        y: p0.y * 0.25 + p1.y * 0.75,
      });
    }
    current = next;
  }
  return current;
}

function densePolygonPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return "";
  let path = `M ${points[0]!.x.toFixed(1)} ${points[0]!.y.toFixed(1)}`;
  for (let index = 1; index < points.length; index += 1) {
    const point = points[index]!;
    path += ` L ${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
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
  return chaikinClosed(points, CHAIKIN_PASSES);
}

export function updateBubbleElasticWarps(
  nodes: BubbleNode[],
  width: number,
  height: number,
): void {
  const anyDragged = nodes.some((node) => node.fx != null);
  const blend = anyDragged ? ELASTIC_BLEND_DRAG : ELASTIC_BLEND;

  for (const node of nodes) {
    if (!node.warpRadii || node.warpRadii.length !== WARP_RADIUS_SAMPLES) {
      node.warpRadii = createWarpRadii(node.r);
    }

    if (node.fx != null) {
      node.warpRadii.fill(node.r);
      continue;
    }

    for (let index = 0; index < WARP_RADIUS_SAMPLES; index += 1) {
      const angle = (index / WARP_RADIUS_SAMPLES) * Math.PI * 2;
      const target = targetRadiusAtAngle(node, angle, nodes, width, height);
      const current = node.warpRadii[index] ?? node.r;
      node.warpRadii[index] = current + (target - current) * blend;
    }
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
    const fallback = outlinePointsFromRadii(node, createWarpRadii(node.r));
    return densePolygonPath(fallback);
  }

  return densePolygonPath(outlinePointsFromRadii(node, radii));
}

export function isBubbleWarped(node: BubbleNode): boolean {
  if (node.fx != null || !node.warpRadii) return false;

  for (let index = 0; index < node.warpRadii.length; index += 16) {
    const radius = node.warpRadii[index] ?? node.r;
    if (Math.abs(radius - node.r) > 1.2) return true;
  }

  return false;
}

export function createBubbleSpringForce(dimensions: { width: number; height: number }) {
  let nodes: BubbleNode[] = [];

  function force(alpha: number) {
    const centerX = dimensions.width / 2;
    const centerY = dimensions.height / 2;

    for (const node of nodes) {
      if (!node.springStrength || node.anchorX == null || node.anchorY == null) continue;

      const toAnchorX = node.anchorX - node.x;
      const toAnchorY = node.anchorY - node.y;
      const anchorDist = Math.hypot(toAnchorX, toAnchorY);

      if (anchorDist < SPRING_STOP_DIST) {
        node.springStrength *= 0.86;
        if (node.springStrength < SPRING_STOP_STRENGTH) {
          clearBubbleSpring(node);
        }
        continue;
      }

      const centerBlend = 0.28;
      const targetX = node.anchorX * (1 - centerBlend) + centerX * centerBlend;
      const targetY = node.anchorY * (1 - centerBlend) + centerY * centerBlend;
      const dx = targetX - node.x;
      const dy = targetY - node.y;
      const pull = 0.14 * node.springStrength * Math.max(alpha, 0.35);

      node.vx += dx * pull;
      node.vy += dy * pull;
      node.vx -= node.vx * 0.018;
      node.vy -= node.vy * 0.018;
      node.springStrength *= 0.9985;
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
      Math.hypot(node.vx, node.vy) > 0.25 ||
      isBubbleWarped(node),
  );
}

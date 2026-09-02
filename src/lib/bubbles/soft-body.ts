import type { BubbleNode } from "@/lib/bubbles/layout";

const OUTLINE_SEGMENTS = 80;
const CONTACT_PAD = 2;
const WALL_PAD = 10;
const SPRING_STOP_DIST = 4;
const SPRING_STOP_STRENGTH = 0.035;

export function createSoftBodyState() {
  return {
    springStrength: 0,
  } as const;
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
  const sinA = Math.sin(localAngle);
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

function radiusAtAngle(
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

    if (wrapRadius != null && overlap > 0) {
      radius = Math.min(radius, wrapRadius * 0.999);
    }

    if (Math.cos(localAngle) < 0) {
      bulge = Math.max(
        bulge,
        overlap * 0.52 * (0.45 + 0.55 * Math.min(1, -Math.cos(localAngle))),
      );
    }
  }

  const wallDist = wallRadiusAtAngle(node, angle, width, height);
  if (wallDist < node.r + CONTACT_PAD) {
    radius = Math.min(radius, wallDist * 0.992);
    if (wallDist < node.r) {
      bulge = Math.max(bulge, (node.r - wallDist) * 0.72);
    }
  }

  radius = Math.max(radius, node.r + bulge);
  return Math.max(node.r * 0.42, Math.min(node.r * 1.75, radius));
}

function smoothClosedPath(points: Array<{ x: number; y: number }>): string {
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

export function computeBubbleOutlinePath(
  node: BubbleNode,
  nodes: BubbleNode[],
  width: number,
  height: number,
): string {
  const points: Array<{ x: number; y: number }> = [];

  for (let index = 0; index < OUTLINE_SEGMENTS; index += 1) {
    const angle = (index / OUTLINE_SEGMENTS) * Math.PI * 2;
    const radius = radiusAtAngle(node, angle, nodes, width, height);
    points.push({
      x: node.x + Math.cos(angle) * radius,
      y: node.y + Math.sin(angle) * radius,
    });
  }

  return smoothClosedPath(points);
}

export function isBubbleWarped(
  node: BubbleNode,
  nodes: BubbleNode[],
  width: number,
  height: number,
): boolean {
  if (node.fx != null) return false;

  for (let index = 0; index < OUTLINE_SEGMENTS; index += 8) {
    const angle = (index / OUTLINE_SEGMENTS) * Math.PI * 2;
    const radius = radiusAtAngle(node, angle, nodes, width, height);
    if (Math.abs(radius - node.r) > 1.5) return true;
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

export function hasActiveBubbleMotion(
  nodes: BubbleNode[],
  width: number,
  height: number,
): boolean {
  return nodes.some(
    (node) =>
      (node.springStrength ?? 0) > SPRING_STOP_STRENGTH ||
      Math.hypot(node.vx, node.vy) > 0.35 ||
      isBubbleWarped(node, nodes, width, height),
  );
}

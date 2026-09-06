import type { BubbleNode } from "@/lib/bubbles/layout";

export const WARP_RADIUS_SAMPLES = 96;
const CONTACT_RANGE = 4;
const WALL_PAD = 14;
const ELASTIC_BLEND = 0.22;
const ELASTIC_BLEND_DRAG = 0.32;
const SPRING_STOP_DIST = 6;
const SPRING_STOP_STRENGTH = 0.03;
const SPRING_DURATION = 1.15;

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

  const targetX = anchorX * 0.55 + centerX * 0.45;
  const targetY = anchorY * 0.55 + centerY * 0.45;
  const dx = targetX - node.x;
  const dy = targetY - node.y;
  const dist = Math.hypot(dx, dy) || 1;

  node.vx = (dx / dist) * Math.min(dist * 0.2, 14);
  node.vy = (dy / dist) * Math.min(dist * 0.2, 14);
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

  let squash = 0;
  let bulgeX = 0;
  let bulgeY = 0;

  for (const other of nodes) {
    if (other.id === node.id) continue;

    const dx = other.x - node.x;
    const dy = other.y - node.y;
    const dist = Math.hypot(dx, dy);
    const sumR = node.r + other.r;
    if (dist >= sumR + CONTACT_RANGE) continue;

    const overlap = Math.max(0, sumR - dist);
    const pressure = Math.min(1, overlap / (sumR * 0.45));
    const otherAngle = Math.atan2(dy, dx);
    const alignment = Math.cos(angle - otherAngle);

    if (alignment > 0) {
      squash = Math.max(squash, pressure * alignment ** 1.6 * 0.22);
    } else {
      const away = -alignment;
      bulgeX += (-dx / (dist || 1)) * pressure * away;
      bulgeY += (-dy / (dist || 1)) * pressure * away;
    }
  }

  const wallDist = wallRadiusAtAngle(node, angle, width, height);
  if (wallDist < node.r + CONTACT_RANGE) {
    const wallPressure = Math.min(1, (node.r + CONTACT_RANGE - wallDist) / (node.r * 0.45));
    if (wallDist <= node.r) {
      squash = Math.max(squash, wallPressure * 0.28);
    }
  }

  const bulgeMag = Math.hypot(bulgeX, bulgeY);
  let bulgeBoost = 0;
  if (bulgeMag > 0.001) {
    const bulgeAngle = Math.atan2(bulgeY, bulgeX);
    bulgeBoost = bulgeMag * 0.16 * Math.max(0, Math.cos(angle - bulgeAngle));
  }

  const radius = node.r * (1 - squash) + node.r * bulgeBoost;
  return Math.max(node.r * 0.82, Math.min(node.r * 1.18, radius));
}

function smoothRadiiInPlace(radii: Float32Array, passes = 4): void {
  const count = radii.length;
  const scratch = new Float32Array(count);

  for (let pass = 0; pass < passes; pass += 1) {
    for (let index = 0; index < count; index += 1) {
      const prev = radii[(index - 1 + count) % count]!;
      const curr = radii[index]!;
      const next = radii[(index + 1) % count]!;
      scratch[index] = prev * 0.2 + curr * 0.6 + next * 0.2;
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

    smoothRadiiInPlace(node.warpRadii, 2);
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

export function createBubbleSpringForce(dimensions: { width: number; height: number }) {
  let nodes: BubbleNode[] = [];

  function force(alpha: number) {
    const centerX = dimensions.width / 2;
    const centerY = dimensions.height / 2;

    for (const node of nodes) {
      if (!node.springStrength || node.anchorX == null || node.anchorY == null) continue;

      node.springElapsed = (node.springElapsed ?? 0) + 0.018;
      const progress = Math.min(1, node.springElapsed / SPRING_DURATION);
      const eased = easeOutCubic(progress);

      const goalX = node.anchorX * (1 - eased) + centerX * eased;
      const goalY = node.anchorY * (1 - eased) + centerY * eased;
      const dx = goalX - node.x;
      const dy = goalY - node.y;
      const dist = Math.hypot(dx, dy);

      if (progress >= 1 && dist < SPRING_STOP_DIST) {
        clearBubbleSpring(node);
        continue;
      }

      const pull = (0.07 * (1 - eased * 0.9) + 0.012) * node.springStrength * Math.max(alpha, 0.3);
      node.vx += dx * pull;
      node.vy += dy * pull;

      const drag = 0.01 + eased * 0.06;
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

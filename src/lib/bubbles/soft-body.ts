import type { BubbleNode } from "@/lib/bubbles/layout";

const SQUISH_DECAY = 0.2;
const MAX_SQUISH = 0.48;
const SPRING_STOP_DIST = 4;
const SPRING_STOP_STRENGTH = 0.035;

export function createSoftBodyState() {
  return {
    sx: 1,
    sy: 1,
    sa: 0,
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

function applyPairSquish(target: BubbleNode, other: BubbleNode): void {
  const dx = other.x - target.x;
  const dy = other.y - target.y;
  let dist = Math.hypot(dx, dy);
  if (dist < 0.001) dist = 0.001;

  const minDist = target.r + other.r;
  const overlap = minDist - dist;
  if (overlap <= 0) return;

  const pushedByDrag = target.fx != null || other.fx != null;
  const strength = Math.min(overlap / minDist, pushedByDrag ? MAX_SQUISH * 1.15 : MAX_SQUISH);
  const nx = dx / dist;
  const ny = dy / dist;
  const angle = Math.atan2(ny, nx);
  const compress = 1 - strength * (pushedByDrag ? 0.66 : 0.58);
  const expand = 1 + strength * (pushedByDrag ? 0.5 : 0.42);

  target.sa = target.sa * 0.55 + angle * 0.45;
  target.sx = Math.min(target.sx, compress);
  target.sy = Math.max(target.sy, expand);
}

export function updateBubbleSquish(nodes: BubbleNode[]): void {
  for (const node of nodes) {
    node.sx += (1 - node.sx) * SQUISH_DECAY;
    node.sy += (1 - node.sy) * SQUISH_DECAY;
    node.sa *= 1 - SQUISH_DECAY;
  }

  for (let i = 0; i < nodes.length; i += 1) {
    for (let j = i + 1; j < nodes.length; j += 1) {
      const a = nodes[i]!;
      const b = nodes[j]!;
      applyPairSquish(a, b);
      applyPairSquish(b, a);
    }
  }
}

export function bubbleVisualTransform(node: BubbleNode, dragging = false): string {
  const pulse = dragging ? 1.04 : 1;
  return `translate(-50%, -50%) rotate(${node.sa}rad) scale(${node.sx * pulse}, ${node.sy * pulse})`;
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
      Math.abs(node.sx - 1) > 0.015 ||
      Math.abs(node.sy - 1) > 0.015 ||
      Math.abs(node.sa) > 0.02,
  );
}

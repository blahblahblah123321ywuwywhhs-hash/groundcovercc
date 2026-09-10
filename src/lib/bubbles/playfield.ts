export interface BubblePlayfield {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
}

/** Full canvas rectangle — hard boundary matches the visible black play area. */
export function resolveRectPlayfield(
  canvasWidth: number,
  canvasHeight: number,
): BubblePlayfield {
  const width = Math.max(0, canvasWidth);
  const height = Math.max(0, canvasHeight);
  return {
    left: 0,
    top: 0,
    right: width,
    bottom: height,
    width,
    height,
    centerX: width / 2,
    centerY: height / 2,
  };
}

/** @deprecated Use resolveRectPlayfield — kept for imports that expected the old name. */
export function resolveSquarePlayfield(
  canvasWidth: number,
  canvasHeight: number,
): BubblePlayfield {
  return resolveRectPlayfield(canvasWidth, canvasHeight);
}

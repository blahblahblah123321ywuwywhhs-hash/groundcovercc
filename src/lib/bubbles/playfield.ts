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

/** Square play area centered inside the measured canvas box. */
export function resolveSquarePlayfield(
  canvasWidth: number,
  canvasHeight: number,
): BubblePlayfield {
  const size = Math.max(0, Math.min(canvasWidth, canvasHeight));
  const left = (canvasWidth - size) / 2;
  const top = (canvasHeight - size) / 2;
  return {
    left,
    top,
    right: left + size,
    bottom: top + size,
    width: size,
    height: size,
    centerX: left + size / 2,
    centerY: top + size / 2,
  };
}

/** Local square coordinates (0…size) for physics/rendering inside the play square. */
export function toLocalPlayfield(field: BubblePlayfield): BubblePlayfield {
  return {
    left: 0,
    top: 0,
    right: field.width,
    bottom: field.height,
    width: field.width,
    height: field.height,
    centerX: field.width / 2,
    centerY: field.height / 2,
  };
}

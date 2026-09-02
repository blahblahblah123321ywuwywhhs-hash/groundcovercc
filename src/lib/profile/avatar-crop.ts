import { AVATAR_IMAGE_OPTIONS } from "@/lib/profile/images";

export const AVATAR_CROP_VIEWPORT_SIZE = 280;
export const AVATAR_CROP_OUTPUT_SIZE = 512;
export const AVATAR_CROP_MAX_ZOOM = 3;

export interface AvatarCropState {
  scale: number;
  offsetX: number;
  offsetY: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function getMinAvatarCropScale(
  imageWidth: number,
  imageHeight: number,
  viewportSize = AVATAR_CROP_VIEWPORT_SIZE,
): number {
  return Math.max(viewportSize / imageWidth, viewportSize / imageHeight);
}

export function getMaxAvatarCropScale(minScale: number): number {
  return minScale * AVATAR_CROP_MAX_ZOOM;
}

export function clampAvatarCropOffset(
  imageWidth: number,
  imageHeight: number,
  scale: number,
  offsetX: number,
  offsetY: number,
  viewportSize = AVATAR_CROP_VIEWPORT_SIZE,
): { offsetX: number; offsetY: number } {
  const displayWidth = imageWidth * scale;
  const displayHeight = imageHeight * scale;
  const maxOffsetX = Math.max(0, (displayWidth - viewportSize) / 2);
  const maxOffsetY = Math.max(0, (displayHeight - viewportSize) / 2);

  return {
    offsetX: clamp(offsetX, -maxOffsetX, maxOffsetX),
    offsetY: clamp(offsetY, -maxOffsetY, maxOffsetY),
  };
}

export function zoomToScale(
  zoom: number,
  minScale: number,
  maxScale: number,
): number {
  return minScale + clamp(zoom, 0, 1) * (maxScale - minScale);
}

export function scaleToZoom(
  scale: number,
  minScale: number,
  maxScale: number,
): number {
  if (maxScale <= minScale) return 0;
  return clamp((scale - minScale) / (maxScale - minScale), 0, 1);
}

export function getInitialAvatarCropState(
  imageWidth: number,
  imageHeight: number,
  viewportSize = AVATAR_CROP_VIEWPORT_SIZE,
): AvatarCropState {
  return {
    scale: getMinAvatarCropScale(imageWidth, imageHeight, viewportSize),
    offsetX: 0,
    offsetY: 0,
  };
}

export async function renderCircularAvatarCrop(
  image: HTMLImageElement,
  crop: AvatarCropState,
  viewportSize = AVATAR_CROP_VIEWPORT_SIZE,
  outputSize = AVATAR_CROP_OUTPUT_SIZE,
): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = outputSize;
  canvas.height = outputSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not process image.");

  const displayWidth = image.width * crop.scale;
  const displayHeight = image.height * crop.scale;
  const imageLeft = viewportSize / 2 + crop.offsetX - displayWidth / 2;
  const imageTop = viewportSize / 2 + crop.offsetY - displayHeight / 2;

  const sourceX = (0 - imageLeft) / crop.scale;
  const sourceY = (0 - imageTop) / crop.scale;
  const sourceWidth = viewportSize / crop.scale;
  const sourceHeight = viewportSize / crop.scale;

  ctx.beginPath();
  ctx.arc(outputSize / 2, outputSize / 2, outputSize / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  ctx.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    outputSize,
    outputSize,
  );

  let quality = AVATAR_IMAGE_OPTIONS.quality;
  let dataUrl = canvas.toDataURL("image/jpeg", quality);

  while (dataUrl.length > AVATAR_IMAGE_OPTIONS.maxBytes && quality > 0.45) {
    quality -= 0.08;
    dataUrl = canvas.toDataURL("image/jpeg", quality);
  }

  if (dataUrl.length > AVATAR_IMAGE_OPTIONS.maxBytes) {
    throw new Error("Image is too large. Try zooming out.");
  }

  return dataUrl;
}

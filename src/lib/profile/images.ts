const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export function isAllowedImageType(type: string): boolean {
  return ALLOWED_TYPES.has(type);
}

export async function processImageFile(
  file: File,
  options: { maxWidth: number; maxHeight: number; quality: number; maxBytes: number },
): Promise<string> {
  if (!isAllowedImageType(file.type)) {
    throw new Error("Use a JPG, PNG, WebP, or GIF image.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(objectUrl);
    const { width, height } = fitWithin(image.width, image.height, options.maxWidth, options.maxHeight);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not process image.");

    ctx.drawImage(image, 0, 0, width, height);
    let quality = options.quality;
    let dataUrl = canvas.toDataURL("image/jpeg", quality);

    while (dataUrl.length > options.maxBytes && quality > 0.45) {
      quality -= 0.08;
      dataUrl = canvas.toDataURL("image/jpeg", quality);
    }

    if (dataUrl.length > options.maxBytes) {
      throw new Error("Image is too large. Try a smaller photo.");
    }

    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not read that image."));
    image.src = src;
  });
}

function fitWithin(
  width: number,
  height: number,
  maxWidth: number,
  maxHeight: number,
): { width: number; height: number } {
  const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

export const AVATAR_IMAGE_OPTIONS = {
  maxWidth: 512,
  maxHeight: 512,
  quality: 0.88,
  maxBytes: 220_000,
} as const;

export const BANNER_IMAGE_OPTIONS = {
  maxWidth: 1600,
  maxHeight: 600,
  quality: 0.86,
  maxBytes: 420_000,
} as const;

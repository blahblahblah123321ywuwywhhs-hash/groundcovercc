"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Minus, Plus, X } from "lucide-react";
import {
  AVATAR_CROP_VIEWPORT_SIZE,
  clampAvatarCropOffset,
  getMaxAvatarCropScale,
  getMinAvatarCropScale,
  renderCircularAvatarCrop,
  scaleToZoom,
  zoomToScale,
  type AvatarCropState,
} from "@/lib/profile/avatar-crop";
import { cn } from "@/lib/utils";

interface AvatarCropDialogProps {
  open: boolean;
  source: string | null;
  onClose: () => void;
  onApply: (dataUrl: string) => void;
  onError: (message: string) => void;
}

export function AvatarCropDialog({
  open,
  source,
  onClose,
  onApply,
  onError,
}: AvatarCropDialogProps) {
  const [mounted, setMounted] = useState(false);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [crop, setCrop] = useState<AvatarCropState>({ scale: 1, offsetX: 0, offsetY: 0 });
  const [dragging, setDragging] = useState(false);
  const cropRef = useRef(crop);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  useEffect(() => {
    cropRef.current = crop;
  }, [crop]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open || !source) {
      setImage(null);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const nextImage = new Image();
    nextImage.onload = () => {
      if (cancelled) return;
      setImage(nextImage);
      const min = getMinAvatarCropScale(nextImage.width, nextImage.height);
      const max = getMaxAvatarCropScale(min);
      const scale = zoomToScale(0.12, min, max);
      const nextCrop = {
        scale,
        ...clampAvatarCropOffset(nextImage.width, nextImage.height, scale, 0, 0),
      };
      cropRef.current = nextCrop;
      setCrop(nextCrop);
      setLoading(false);
    };
    nextImage.onerror = () => {
      if (cancelled) return;
      setLoading(false);
      onError("Could not read that image.");
      onClose();
    };
    nextImage.src = source;

    return () => {
      cancelled = true;
    };
  }, [onClose, onError, open, source]);

  const minScale = useMemo(
    () => (image ? getMinAvatarCropScale(image.width, image.height) : 1),
    [image],
  );
  const maxScale = useMemo(() => getMaxAvatarCropScale(minScale), [minScale]);
  const zoom = scaleToZoom(crop.scale, minScale, maxScale);

  const updateCrop = useCallback(
    (updater: AvatarCropState | ((current: AvatarCropState) => AvatarCropState)) => {
      if (!image) return;
      setCrop((current) => {
        const next = typeof updater === "function" ? updater(current) : updater;
        const clamped = {
          scale: next.scale,
          ...clampAvatarCropOffset(
            image.width,
            image.height,
            next.scale,
            next.offsetX,
            next.offsetY,
          ),
        };
        cropRef.current = clamped;
        return clamped;
      });
    },
    [image],
  );

  const endDrag = useCallback((pointerId: number) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== pointerId) return;
    dragRef.current = null;
    setDragging(false);
  }, []);

  useEffect(() => {
    if (!dragging) return;

    const handlePointerMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId || !image) return;

      updateCrop((current) => ({
        ...current,
        offsetX: drag.offsetX + (event.clientX - drag.startX),
        offsetY: drag.offsetY + (event.clientY - drag.startY),
      }));
    };

    const handlePointerUp = (event: PointerEvent) => {
      endDrag(event.pointerId);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [dragging, endDrag, image, updateCrop]);

  const setZoom = useCallback(
    (nextZoom: number) => {
      updateCrop((current) => ({
        ...current,
        scale: zoomToScale(nextZoom, minScale, maxScale),
      }));
    },
    [maxScale, minScale, updateCrop],
  );

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!image || applying) return;
    event.preventDefault();
    setDragging(true);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: cropRef.current.offsetX,
      offsetY: cropRef.current.offsetY,
    };
  };

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    if (!image) return;
    event.preventDefault();
    const delta = event.deltaY > 0 ? -0.04 : 0.04;
    setZoom(zoom + delta);
  };

  const applyCrop = async () => {
    if (!image) return;
    setApplying(true);
    try {
      const dataUrl = await renderCircularAvatarCrop(image, cropRef.current);
      onApply(dataUrl);
      onClose();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not crop image.");
    } finally {
      setApplying(false);
    }
  };

  if (!open || !mounted || !source) return null;

  const displayWidth = image ? image.width * crop.scale : 0;
  const displayHeight = image ? image.height * crop.scale : 0;
  const imageLeft = AVATAR_CROP_VIEWPORT_SIZE / 2 + crop.offsetX - displayWidth / 2;
  const imageTop = AVATAR_CROP_VIEWPORT_SIZE / 2 + crop.offsetY - displayHeight / 2;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex min-h-screen items-end justify-center sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Close avatar crop dialog"
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="avatar-crop-title"
        className="relative z-[101] flex w-full max-w-md flex-col overflow-hidden rounded-t-2xl border border-purple-900/30 bg-[#101018] shadow-2xl shadow-black/60 sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-purple-900/20 px-4 py-3">
          <h2 id="avatar-crop-title" className="text-sm font-semibold text-zinc-100">
            Edit profile picture
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-zinc-500 transition hover:bg-violet-500/10 hover:text-zinc-300"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-4 py-5">
          <div
            className="relative mx-auto overflow-hidden rounded-full bg-zinc-900"
            style={{
              width: AVATAR_CROP_VIEWPORT_SIZE,
              height: AVATAR_CROP_VIEWPORT_SIZE,
            }}
            onWheel={handleWheel}
          >
            {loading || !image ? (
              <div className="flex h-full w-full items-center justify-center text-zinc-500">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={source}
                alt=""
                draggable={false}
                className="absolute max-w-none pointer-events-none"
                style={{
                  left: imageLeft,
                  top: imageTop,
                  width: displayWidth,
                  height: displayHeight,
                }}
              />
            )}

            <div
              className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-white/90"
              aria-hidden
            />
            <div
              className="pointer-events-none absolute inset-0 rounded-full"
              style={{ boxShadow: "0 0 0 9999px rgba(0,0,0,0.62)" }}
              aria-hidden
            />

            <div
              className={cn(
                "absolute inset-0 z-10 touch-none select-none",
                dragging ? "cursor-grabbing" : "cursor-grab",
              )}
              onPointerDown={handlePointerDown}
              aria-label="Drag to reposition profile picture"
              role="presentation"
            />
          </div>

          <p className="mt-3 text-center text-xs text-zinc-500">
            Drag the photo to reposition, or use the slider to zoom.
          </p>
        </div>

        <div className="border-t border-purple-900/20 bg-[#0a0a0f] px-4 py-4">
          <div className="mb-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setZoom(zoom - 0.08)}
              disabled={loading || applying || zoom <= 0}
              className="rounded-full border border-purple-900/30 p-2 text-zinc-400 transition hover:text-zinc-200 disabled:opacity-40"
              aria-label="Zoom out"
            >
              <Minus className="h-4 w-4" />
            </button>

            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(zoom * 100)}
              onChange={(event) => setZoom(Number(event.target.value) / 100)}
              disabled={loading || applying || !image}
              className={cn(
                "h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-zinc-800",
                "[&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none",
                "[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-violet-400",
                "[&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full",
                "[&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-violet-400",
              )}
              aria-label="Zoom"
            />

            <button
              type="button"
              onClick={() => setZoom(zoom + 0.08)}
              disabled={loading || applying || zoom >= 1}
              className="rounded-full border border-purple-900/30 p-2 text-zinc-400 transition hover:text-zinc-200 disabled:opacity-40"
              aria-label="Zoom in"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={applying}
              className="flex-1 rounded-xl border border-purple-900/30 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-900/80 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void applyCrop()}
              disabled={loading || applying || !image}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-violet-400 disabled:opacity-60"
            >
              {applying && <Loader2 className="h-4 w-4 animate-spin" />}
              Apply
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

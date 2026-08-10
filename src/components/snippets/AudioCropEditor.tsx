"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import {
  cropAudioBuffer,
  decodeAudioFile,
  formatAudioTime,
} from "@/lib/audio/process-audio";
import { cn } from "@/lib/utils";

interface AudioCropEditorProps {
  file: File | null;
  onCropped: (payload: {
    dataUrl: string;
    durationMs: number;
    cropStartMs: number;
    cropEndMs: number;
  }) => void;
  onError: (message: string | null) => void;
}

export function AudioCropEditor({ file, onCropped, onError }: AudioCropEditorProps) {
  const [buffer, setBuffer] = useState<AudioBuffer | null>(null);
  const [loading, setLoading] = useState(false);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(0);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setBuffer(null);
      setStartSec(0);
      setEndSec(0);
      setPreviewUrl(null);
      return;
    }

    let cancelled = false;
    (async () => {
      setLoading(true);
      onError(null);
      try {
        const decoded = await decodeAudioFile(file);
        if (cancelled) return;
        setBuffer(decoded);
        setStartSec(0);
        setEndSec(Math.min(decoded.duration, 30));
      } catch (error) {
        if (!cancelled) {
          onError(error instanceof Error ? error.message : "Could not load audio.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [file, onError]);

  const duration = buffer?.duration ?? 0;

  const cropPreview = useCallback(async () => {
    if (!buffer) return;
    onError(null);
    setLoading(true);
    try {
      const cropped = await cropAudioBuffer(buffer, startSec, endSec);
      setPreviewUrl(cropped.dataUrl);
      onCropped({
        dataUrl: cropped.dataUrl,
        durationMs: cropped.durationMs,
        cropStartMs: Math.round(startSec * 1000),
        cropEndMs: Math.round(endSec * 1000),
      });
    } catch (error) {
      onError(error instanceof Error ? error.message : "Could not crop audio.");
    } finally {
      setLoading(false);
    }
  }, [buffer, endSec, onCropped, onError, startSec]);

  useEffect(() => {
    if (!buffer) return;
    const timer = setTimeout(() => {
      cropPreview();
    }, 250);
    return () => clearTimeout(timer);
  }, [buffer, startSec, endSec, cropPreview]);

  const togglePreview = () => {
    const audio = audioRef.current;
    if (!audio || !previewUrl) return;

    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }

    audio.currentTime = 0;
    void audio.play();
    setPlaying(true);
  };

  const selectionWidth = useMemo(() => {
    if (!duration) return 0;
    return ((endSec - startSec) / duration) * 100;
  }, [duration, endSec, startSec]);

  const selectionLeft = useMemo(() => {
    if (!duration) return 0;
    return (startSec / duration) * 100;
  }, [duration, startSec]);

  if (!file) {
    return (
      <div className="rounded-xl border border-dashed border-purple-900/35 bg-zinc-900/20 px-4 py-8 text-center text-sm text-zinc-500">
        Upload a beat or snippet to crop the preview window.
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-xl border border-purple-900/25 bg-zinc-900/30 p-4">
      {loading && !buffer ? (
        <p className="text-sm text-zinc-500">Decoding audio…</p>
      ) : (
        <>
          <div>
            <div className="mb-2 flex items-center justify-between text-xs text-zinc-500">
              <span>Crop window</span>
              <span>
                {formatAudioTime(startSec)} – {formatAudioTime(endSec)} (
                {formatAudioTime(endSec - startSec)})
              </span>
            </div>
            <div className="relative h-10 overflow-hidden rounded-lg bg-zinc-950">
              <div className="absolute inset-0 bg-gradient-to-r from-violet-500/10 via-violet-500/20 to-violet-500/10" />
              <div
                className="absolute inset-y-0 rounded-md border border-violet-400/50 bg-violet-500/20"
                style={{ left: `${selectionLeft}%`, width: `${selectionWidth}%` }}
              />
            </div>
          </div>

          <label className="block text-xs text-zinc-500">
            Start ({formatAudioTime(startSec)})
            <input
              type="range"
              min={0}
              max={Math.max(duration - 0.25, 0)}
              step={0.05}
              value={startSec}
              onChange={(event) => {
                const next = Number(event.target.value);
                setStartSec(next);
                if (next >= endSec - 0.25) setEndSec(Math.min(next + 0.25, duration));
              }}
              className="mt-1 w-full accent-violet-500"
            />
          </label>

          <label className="block text-xs text-zinc-500">
            End ({formatAudioTime(endSec)})
            <input
              type="range"
              min={0.25}
              max={duration}
              step={0.05}
              value={endSec}
              onChange={(event) => {
                const next = Number(event.target.value);
                setEndSec(next);
                if (next <= startSec + 0.25) setStartSec(Math.max(next - 0.25, 0));
              }}
              className="mt-1 w-full accent-violet-500"
            />
          </label>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={togglePreview}
              disabled={!previewUrl}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition",
                previewUrl
                  ? "border-violet-500/30 text-violet-200 hover:bg-violet-500/10"
                  : "border-purple-900/20 text-zinc-600",
              )}
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              Preview crop
            </button>
            {previewUrl && (
              // eslint-disable-next-line jsx-a11y/media-has-caption
              <audio
                ref={audioRef}
                src={previewUrl}
                onEnded={() => setPlaying(false)}
                className="hidden"
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}

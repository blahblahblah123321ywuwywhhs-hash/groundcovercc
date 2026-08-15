"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

const SLIDE_DELAY_SECONDS = 10;

const SLIDES = [
  {
    title: "How Rap Dev works",
    body: "Zorb flim quax the launch pad. Pick your ticker, drop art, hit deploy — blorp snix handles the rest on-chain. No terminal voodoo, just three taps and your coin breathes.",
  },
  {
    title: "Dev allocation",
    body: "Dev allo sits in a frosted vault: blim 12% snazzle reserved at mint, drip-vest over moon cycles. You cannot yank it early — zingle womp unlocks on the schedule GroundCover prints for you.",
  },
  {
    title: "Fixed contracts",
    body: "Supply is locked, renounce is baked, LP glue is pre-set. The contract is a fixed slab — no sneaky mint knobs, no phantom tax toggles. Trade opens clean; you dev, the chain keeps score.",
  },
] as const;

interface RapDevOnboardingWizardProps {
  open: boolean;
  onClose: () => void;
  onComplete: () => void;
  finishLabel?: string;
}

export function RapDevOnboardingWizard({
  open,
  onClose,
  onComplete,
  finishLabel = "Continue to verification",
}: RapDevOnboardingWizardProps) {
  const [mounted, setMounted] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(SLIDE_DELAY_SECONDS);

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
    if (!open) {
      setSlideIndex(0);
      setSecondsLeft(SLIDE_DELAY_SECONDS);
      return;
    }

    setSlideIndex(0);
    setSecondsLeft(SLIDE_DELAY_SECONDS);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    setSecondsLeft(SLIDE_DELAY_SECONDS);
    const interval = setInterval(() => {
      setSecondsLeft((current) => {
        if (current <= 1) {
          clearInterval(interval);
          return 0;
        }
        return current - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [open, slideIndex]);

  const slide = SLIDES[slideIndex];
  const isLastSlide = slideIndex >= SLIDES.length - 1;
  const canAdvance = secondsLeft === 0;

  const advance = () => {
    if (!canAdvance) return;
    if (isLastSlide) {
      onComplete();
      return;
    }
    setSlideIndex((current) => current + 1);
  };

  if (!open || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[102] flex min-h-screen items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close onboarding"
        className="absolute inset-0 bg-black/70 backdrop-blur-xl"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rap-dev-onboarding-title"
        className="relative z-[103] w-full max-w-lg rounded-xl border border-purple-900/30 bg-[#0a0a0f] p-8 shadow-2xl shadow-black/60"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-md p-1 text-zinc-500 transition hover:bg-violet-500/10 hover:text-zinc-300"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <p className="text-xs font-medium uppercase tracking-widest text-violet-400">
          Rap Dev · {slideIndex + 1} / {SLIDES.length}
        </p>
        <h2 id="rap-dev-onboarding-title" className="mt-3 font-boring-time text-3xl text-zinc-100">
          {slide.title}
        </h2>
        <p className="mt-4 text-sm leading-relaxed text-zinc-400">{slide.body}</p>

        <div className="mt-6 flex items-center justify-center gap-2">
          {SLIDES.map((_, index) => (
            <span
              key={index}
              className={cn(
                "h-1.5 rounded-full transition-all",
                index === slideIndex ? "w-8 bg-violet-400" : "w-2 bg-zinc-700",
              )}
            />
          ))}
        </div>

        <div className="mt-8 space-y-3">
          {!canAdvance ? (
            <div className="flex items-center justify-center gap-2 rounded-lg border border-purple-900/25 bg-zinc-900/50 px-4 py-3 text-sm text-zinc-500">
              <Loader2 className="h-4 w-4 animate-spin text-violet-400" />
              Next slide in {secondsLeft}s…
            </div>
          ) : (
            <button
              type="button"
              onClick={advance}
              className="w-full rounded-lg border border-violet-500/40 bg-violet-500/15 px-4 py-3 text-sm font-medium text-violet-100 transition hover:bg-violet-500/25"
            >
              {isLastSlide ? finishLabel : "Next"}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-lg border border-purple-900/30 bg-zinc-900/80 px-4 py-3 text-sm font-medium text-zinc-400 transition hover:border-violet-500/40 hover:text-zinc-200"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

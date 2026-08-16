"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CloudSun, Music2, Sparkles, Wallet } from "lucide-react";
import { markFanOnboardingSeen } from "@/lib/experience/onboarding";

const SLIDES = [
  {
    icon: Music2,
    title: "Follow your favorite rappers",
    body: "See new drops, beat previews, and announcements from artists you actually care about — not random charts.",
  },
  {
    icon: Sparkles,
    title: "Tap a coin to check it out",
    body: "Bubbles show what's moving. Tap one to see the artist, safety checks, and how to buy in.",
  },
  {
    icon: Wallet,
    title: "Stack coins in My stack",
    body: "Coins you pick up land in your stack — like digital merch. Try Practice mode first if you want zero risk.",
  },
  {
    icon: CloudSun,
    title: "Red days are normal",
    body: "Coins go up and down every day — that's not a scam, it's memecoins. Only stack what you'd spend on a drop. A chill day doesn't mean leave.",
  },
] as const;

interface FanOnboardingWizardProps {
  open: boolean;
  onClose: () => void;
}

export function FanOnboardingWizard({ open, onClose }: FanOnboardingWizardProps) {
  const [mounted, setMounted] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) {
      setStep(0);
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!mounted || !open) return null;

  const slide = SLIDES[step];
  const Icon = slide.icon;
  const isLast = step === SLIDES.length - 1;

  const finish = () => {
    markFanOnboardingSeen();
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/75 p-4 backdrop-blur-sm sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl border border-purple-900/40 bg-[#0a0a0f] p-6 shadow-2xl"
      >
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
          <Icon className="h-6 w-6" />
        </div>
        <p className="text-xs uppercase tracking-wide text-violet-400">
          Step {step + 1} of {SLIDES.length}
        </p>
        <h2 className="mt-2 text-xl font-semibold text-zinc-100">{slide.title}</h2>
        <p className="mt-3 text-sm leading-relaxed text-zinc-400">{slide.body}</p>

        <div className="mt-6 flex gap-2">
          {SLIDES.map((_, index) => (
            <span
              key={index}
              className={`h-1.5 flex-1 rounded-full ${
                index <= step ? "bg-violet-500" : "bg-zinc-800"
              }`}
            />
          ))}
        </div>

        <div className="mt-6 flex gap-3">
          {!isLast ? (
            <>
              <button
                type="button"
                onClick={finish}
                className="rounded-xl px-4 py-3 text-sm text-zinc-500 hover:text-zinc-300"
              >
                Skip
              </button>
              <button
                type="button"
                onClick={() => setStep((current) => current + 1)}
                className="flex-1 rounded-xl bg-violet-500 py-3 text-sm font-semibold text-black hover:bg-violet-400"
              >
                Next
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={finish}
              className="w-full rounded-xl bg-violet-500 py-3 text-sm font-semibold text-black hover:bg-violet-400"
            >
              Let's go
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

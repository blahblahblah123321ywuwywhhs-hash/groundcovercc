"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Mail, X } from "lucide-react";
import { RAP_DEV_VERIFICATION_EMAIL } from "@/lib/constants";

interface RapDevVerificationDialogProps {
  open: boolean;
  onClose: () => void;
}

export function RapDevVerificationDialog({
  open,
  onClose,
}: RapDevVerificationDialogProps) {
  const [mounted, setMounted] = useState(false);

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

  if (!open || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex min-h-screen items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close verification dialog"
        className="absolute inset-0 bg-black/60 backdrop-blur-xl"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rap-dev-verification-title"
        className="relative z-[101] w-full max-w-md rounded-xl border border-purple-900/30 bg-[#0a0a0f] p-8 text-center shadow-2xl shadow-black/60"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-md p-1 text-zinc-500 transition hover:bg-violet-500/10 hover:text-zinc-300"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-violet-500/15 text-violet-400">
          <Mail className="h-5 w-5" />
        </div>

        <h2
          id="rap-dev-verification-title"
          className="font-boring-time text-3xl text-zinc-100"
        >
          Rap Dev
        </h2>

        <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-zinc-400">
          Email{" "}
          <a
            href={`mailto:${RAP_DEV_VERIFICATION_EMAIL}`}
            className="font-medium text-violet-300 underline decoration-violet-500/40 underline-offset-2 hover:text-violet-200"
          >
            {RAP_DEV_VERIFICATION_EMAIL}
          </a>{" "}
          for verification.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-8 w-full rounded-lg border border-purple-900/30 bg-zinc-900/80 px-4 py-3 text-sm font-medium text-zinc-100 transition hover:border-violet-500/40 hover:bg-violet-500/10"
        >
          Close
        </button>
      </div>
    </div>,
    document.body,
  );
}

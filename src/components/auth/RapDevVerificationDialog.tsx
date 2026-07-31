"use client";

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
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close verification dialog"
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rap-dev-verification-title"
        className="relative w-full max-w-md rounded-2xl border border-purple-900/25 bg-[#0a0a0f] p-6 shadow-2xl shadow-black/50"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-md p-1 text-zinc-500 transition hover:bg-violet-500/10 hover:text-zinc-300"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
          <Mail className="h-5 w-5" />
        </div>

        <h2
          id="rap-dev-verification-title"
          className="text-lg font-semibold text-zinc-100"
        >
          Rap Dev Verification
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-500">
          Rap Dev access requires manual approval. Email{" "}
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
          className="mt-6 w-full rounded-xl border border-purple-900/30 bg-zinc-900/80 px-4 py-3 text-sm font-medium text-zinc-100 transition hover:border-violet-500/40 hover:bg-violet-500/10"
        >
          Close
        </button>
      </div>
    </div>
  );
}

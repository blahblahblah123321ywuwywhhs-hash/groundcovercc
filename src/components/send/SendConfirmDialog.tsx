"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, X } from "lucide-react";
import { SEND_CONFIRM_SECONDS } from "@/lib/send/types";
import { cn } from "@/lib/utils";

interface SendConfirmDialogProps {
  open: boolean;
  amountLabel: string;
  tokenSymbol: string;
  recipientLabel: string;
  executing?: boolean;
  onCancel: () => void;
  onComplete: () => void;
}

export function SendConfirmDialog({
  open,
  amountLabel,
  tokenSymbol,
  recipientLabel,
  executing = false,
  onCancel,
  onComplete,
}: SendConfirmDialogProps) {
  const [mounted, setMounted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(SEND_CONFIRM_SECONDS);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) {
      setSecondsLeft(SEND_CONFIRM_SECONDS);
      completedRef.current = false;
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open || executing) return;

    setSecondsLeft(SEND_CONFIRM_SECONDS);
    completedRef.current = false;

    const timer = setInterval(() => {
      setSecondsLeft((current) => {
        if (current <= 1) {
          clearInterval(timer);
          if (!completedRef.current) {
            completedRef.current = true;
            onCompleteRef.current();
          }
          return 0;
        }
        return current - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [open, executing]);

  if (!mounted || !open) return null;

  const progress =
    ((SEND_CONFIRM_SECONDS - secondsLeft) / SEND_CONFIRM_SECONDS) * 100;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="send-confirm-title"
        className="w-full max-w-md rounded-2xl border border-purple-900/40 bg-[#0a0a0f] p-6 shadow-2xl shadow-black/50"
      >
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h2 id="send-confirm-title" className="text-lg font-semibold text-zinc-100">
              Confirm send
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              You have {SEND_CONFIRM_SECONDS} seconds to cancel before the transfer starts.
            </p>
          </div>
          {!executing && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg p-1 text-zinc-500 transition hover:bg-zinc-900 hover:text-zinc-300"
              aria-label="Cancel send"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="mb-5 rounded-xl border border-purple-900/30 bg-zinc-900/40 p-4">
          <p className="text-sm text-zinc-400">Sending</p>
          <p className="mt-1 text-2xl font-semibold text-zinc-100">
            {amountLabel} {tokenSymbol}
          </p>
          <p className="mt-2 text-sm text-violet-300">to {recipientLabel}</p>
        </div>

        {executing ? (
          <div className="flex items-center justify-center gap-2 py-6 text-sm text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            Building transfer — sign in your wallet…
          </div>
        ) : (
          <>
            <div className="mb-4 text-center">
              <p className="text-[10px] uppercase tracking-wide text-zinc-500">
                Sending in
              </p>
              <p
                className={cn(
                  "font-mono text-5xl font-semibold tabular-nums",
                  secondsLeft <= 3 ? "text-rose-400" : "text-violet-300",
                )}
              >
                {secondsLeft}s
              </p>
            </div>

            <div className="mb-5 h-2 overflow-hidden rounded-full bg-zinc-900">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-rose-500 transition-all duration-1000 ease-linear"
                style={{ width: `${progress}%` }}
              />
            </div>

            <button
              type="button"
              onClick={onCancel}
              className="w-full rounded-xl border border-rose-500/30 bg-rose-500/10 py-3 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/20"
            >
              Cancel send
            </button>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

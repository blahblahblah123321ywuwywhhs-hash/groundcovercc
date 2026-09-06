"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import {
  depositStatusLabel,
  fetchDepositStatus,
} from "@/lib/deposits/client";
import type { DepositPublicView } from "@/lib/deposits/types";

interface DepositStatusBannerProps {
  onComplete?: () => void;
}

export function DepositStatusBanner({ onComplete }: DepositStatusBannerProps) {
  const searchParams = useSearchParams();
  const depositFlag = searchParams.get("deposit");
  const depositId = searchParams.get("id");
  const [deposit, setDeposit] = useState<DepositPublicView | null>(null);

  useEffect(() => {
    if (!depositId || depositFlag !== "success") return;

    let cancelled = false;
    let attempts = 0;

    const poll = async () => {
      const result = await fetchDepositStatus(depositId);
      if (cancelled || !result) return;
      setDeposit(result);
      if (result.status === "completed") {
        onComplete?.();
        return;
      }
      if (result.status === "failed" || result.status === "refunded") return;
      if (attempts < 30) {
        attempts += 1;
        setTimeout(poll, 2000);
      }
    };

    void poll();
    return () => {
      cancelled = true;
    };
  }, [depositFlag, depositId, onComplete]);

  if (depositFlag === "cancel") {
    return (
      <div className="rounded-xl border border-zinc-800/40 bg-zinc-900/40 px-4 py-3 text-sm text-zinc-400">
        Checkout canceled. No charge was made.
      </div>
    );
  }

  if (depositFlag !== "success" || !depositId) return null;

  if (!deposit) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-zinc-800/40 bg-zinc-900/40 px-4 py-3 text-sm text-zinc-400">
        <Loader2 className="h-4 w-4 animate-spin" />
        Confirming your deposit…
      </div>
    );
  }

  const complete = deposit.status === "completed";
  const failed = deposit.status === "failed" || deposit.status === "refunded";

  return (
    <div
      className={`rounded-xl border px-4 py-3 text-sm ${
        complete
          ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-200"
          : failed
            ? "border-rose-500/20 bg-rose-500/10 text-rose-200"
            : "border-zinc-800/40 bg-zinc-900/40 text-zinc-300"
      }`}
    >
      <div className="flex items-start gap-2">
        {complete ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
        ) : failed ? (
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
        ) : (
          <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" />
        )}
        <div>
          <p className="font-medium">
            {complete
              ? `${deposit.amountSol.toFixed(4)} SOL sent to Phantom`
              : depositStatusLabel(deposit.status)}
          </p>
          {deposit.failureReason && (
            <p className="mt-1 text-xs opacity-90">{deposit.failureReason}</p>
          )}
          {deposit.explorerUrl && (
            <Link
              href={deposit.explorerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-block text-xs underline"
            >
              View transaction
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

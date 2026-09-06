"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { CreditCard, Loader2, X } from "lucide-react";
import {
  createDepositCheckout,
  fetchDepositConfig,
  formatUsdCents,
  type DepositConfig,
} from "@/lib/deposits/client";

interface AddFundsModalProps {
  open: boolean;
  onClose: () => void;
}

export function AddFundsModal({ open, onClose }: AddFundsModalProps) {
  const { publicKey, connected } = useWallet();
  const [config, setConfig] = useState<DepositConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(false);
  const [selectedCents, setSelectedCents] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoadingConfig(true);
    void fetchDepositConfig()
      .then((value) => {
        setConfig(value);
        if (value?.presetsUsdCents[0]) {
          setSelectedCents(value.presetsUsdCents[0]);
        }
      })
      .finally(() => setLoadingConfig(false));
  }, [open]);

  const feePreview = useMemo(() => {
    if (!config || selectedCents == null) return null;
    const feeCents = Math.ceil((selectedCents * config.feeBps) / 10_000);
    return {
      feeCents,
      totalCents: selectedCents + feeCents,
    };
  }, [config, selectedCents]);

  const handleCheckout = useCallback(async () => {
    if (!publicKey || selectedCents == null) return;
    setBusy(true);
    setError(null);
    try {
      const { checkoutUrl } = await createDepositCheckout({
        walletAddress: publicKey.toBase58(),
        amountUsdCents: selectedCents,
      });
      window.location.href = checkoutUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed.");
      setBusy(false);
    }
  }, [publicKey, selectedCents]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800/50 bg-[#181818] shadow-2xl">
        <div className="flex items-start justify-between border-b border-zinc-800/40 px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-zinc-100">Add SOL with card</h2>
            <p className="mt-1 text-sm text-zinc-500">
              SOL is sent to your connected Phantom wallet after payment.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          {!connected || !publicKey ? (
            <p className="rounded-lg border border-zinc-800/40 px-4 py-3 text-sm text-zinc-400">
              Connect Phantom first, then add funds.
            </p>
          ) : loadingConfig ? (
            <p className="flex items-center gap-2 text-sm text-zinc-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading deposit options…
            </p>
          ) : !config?.enabled ? (
            <p className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
              Card deposits are not live yet. The site owner needs to finish Stripe setup
              (see docs/DEPOSITS_SETUP.md).
            </p>
          ) : !config.treasuryConfigured ? (
            <p className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
              Payments can be collected, but the treasury wallet is not configured yet. Add{" "}
              <code className="text-amber-100">TREASURY_WALLET_SECRET</code> and fund it with SOL.
            </p>
          ) : (
            <>
              <div className="rounded-lg border border-zinc-800/40 bg-zinc-900/40 px-3 py-2 text-xs text-zinc-500">
                Destination:{" "}
                <span className="font-mono text-zinc-300">
                  {publicKey.toBase58().slice(0, 6)}…{publicKey.toBase58().slice(-6)}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {config.presetsUsdCents.map((cents) => (
                  <button
                    key={cents}
                    type="button"
                    onClick={() => setSelectedCents(cents)}
                    className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${
                      selectedCents === cents
                        ? "border-zinc-500 bg-zinc-800 text-zinc-100"
                        : "border-zinc-800/50 text-zinc-400 hover:border-zinc-600/50 hover:text-zinc-200"
                    }`}
                  >
                    {formatUsdCents(cents)}
                  </button>
                ))}
              </div>

              {feePreview && (
                <div className="rounded-lg border border-zinc-800/40 px-3 py-2 text-xs text-zinc-500">
                  <div className="flex justify-between">
                    <span>SOL purchase</span>
                    <span>{formatUsdCents(selectedCents ?? 0)}</span>
                  </div>
                  <div className="mt-1 flex justify-between">
                    <span>Processing fee ({config.feeBps / 100}%)</span>
                    <span>{formatUsdCents(feePreview.feeCents)}</span>
                  </div>
                  <div className="mt-2 flex justify-between border-t border-zinc-800/40 pt-2 font-medium text-zinc-300">
                    <span>Total charged</span>
                    <span>{formatUsdCents(feePreview.totalCents)}</span>
                  </div>
                </div>
              )}

              <p className="text-xs leading-relaxed text-zinc-600">
                Debit and credit cards work best. Prepaid and Visa gift cards are often declined
                by Stripe. You must be logged in.
              </p>
            </>
          )}

          {error && (
            <p className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-zinc-800/40 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm text-zinc-400 hover:text-zinc-200"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={
              busy ||
              !connected ||
              !publicKey ||
              !config?.enabled ||
              !config.treasuryConfigured ||
              selectedCents == null
            }
            onClick={() => void handleCheckout()}
            className="inline-flex items-center gap-2 rounded-lg bg-zinc-200 px-4 py-2 text-sm font-semibold text-black hover:bg-zinc-300 disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CreditCard className="h-4 w-4" />
            )}
            Continue to checkout
          </button>
        </div>
      </div>
    </div>
  );
}

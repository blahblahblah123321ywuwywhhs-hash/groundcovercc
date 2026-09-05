"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import { Loader2, ShoppingBag, Tag } from "lucide-react";
import { formatUsd } from "@/lib/format";
import type { RapSnapshot } from "@/lib/launch/rap";
import type { StackListing } from "@/lib/launch/stack-exchange-store";
import type { StackExchangeTier } from "@/lib/launch/stack-exchange";
import { buildEscrowDepositTransaction } from "@/lib/stack-exchange/escrow-client";
import { buildSolTransferTransaction } from "@/lib/stack-exchange/payments";
import { scrollToHashSection } from "@/lib/scroll/main-panel";
import { cn } from "@/lib/utils";

interface StackExchangeState {
  tier: StackExchangeTier;
  tierLabel: string;
  unlocked: boolean;
  unlockAt: number;
  daysUntilUnlock: number;
  maxOpenListings: number;
  rap: RapSnapshot;
  rapBand: { minMultiple: number; maxMultiple: number };
  referencePriceUsd: number;
  listings: StackListing[];
  escrowEnabled?: boolean;
  escrowWallet?: string | null;
}

interface StackExchangePanelProps {
  mint: string;
  symbol: string;
  compact?: boolean;
}

export function StackExchangePanel({ mint, symbol, compact = false }: StackExchangePanelProps) {
  const { publicKey, signTransaction, connected } = useWallet();
  const { connection } = useConnection();
  const [state, setState] = useState<StackExchangeState | null>(null);
  const [loading, setLoading] = useState(true);
  const [tokenAmount, setTokenAmount] = useState("");
  const [askPriceSol, setAskPriceSol] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [buyingId, setBuyingId] = useState<string | null>(null);

  const loadMarket = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/stack-exchange/listings?mint=${encodeURIComponent(mint)}`);
      const json = (await response.json()) as StackExchangeState & { error?: string };
      if (!response.ok) throw new Error(json.error ?? "Failed to load Stack Exchange");
      setState(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load Stack Exchange");
    } finally {
      setLoading(false);
    }
  }, [mint]);

  useEffect(() => {
    loadMarket();
  }, [loadMarket]);

  useEffect(() => {
    if (window.location.hash !== "#stack-exchange") return;
    const timer = window.setTimeout(() => scrollToHashSection("stack-exchange"), 350);
    return () => window.clearTimeout(timer);
  }, [loading, state]);

  const impliedBand = useMemo(() => {
    if (!state || !tokenAmount || !askPriceSol) return null;
    const amount = Number(tokenAmount);
    const sol = Number(askPriceSol);
    if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(sol) || sol <= 0) return null;
    const perToken = sol / amount;
    const min = state.rap.rapSolPerToken * state.rapBand.minMultiple;
    const max = state.rap.rapSolPerToken * state.rapBand.maxMultiple;
    const ok = perToken >= min && perToken <= max;
    return { perToken, min, max, ok };
  }, [askPriceSol, state, tokenAmount]);

  const postListing = async () => {
    if (!publicKey || !signTransaction) {
      setError("Connect wallet to list from your stack.");
      return;
    }
    if (!state?.unlocked) {
      setError("Stack Exchange is not open for this coin yet.");
      return;
    }

    const sol = Number(askPriceSol);
    if (!tokenAmount || !Number.isFinite(sol) || sol <= 0) {
      setError("Enter token amount and ask price in SOL.");
      return;
    }

    setSubmitting(true);
    setMessage(null);
    setError(null);
    try {
      let depositSignature: string | undefined;

      if (state.escrowEnabled && state.escrowWallet) {
        const transaction = await buildEscrowDepositTransaction({
          connection,
          mint: new PublicKey(mint),
          seller: publicKey,
          escrowWallet: new PublicKey(state.escrowWallet),
          tokenAmount,
        });
        const signed = await signTransaction(transaction);
        depositSignature = await connection.sendRawTransaction(signed.serialize(), {
          skipPreflight: false,
        });
        await connection.confirmTransaction(depositSignature, "confirmed");
      }

      const response = await fetch("/api/stack-exchange/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mint,
          sellerWallet: publicKey.toBase58(),
          tokenAmount,
          askPriceSol: sol,
          note: note.trim() || undefined,
          depositSignature,
        }),
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(json.error ?? "Failed to post listing");
      setTokenAmount("");
      setAskPriceSol("");
      setNote("");
      setMessage(
        state.escrowEnabled
          ? "Listing live — tokens held in escrow until sold or cancelled."
          : "Listing posted on Stack Exchange.",
      );
      await loadMarket();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to post listing");
    } finally {
      setSubmitting(false);
    }
  };

  const buyListing = async (listing: StackListing) => {
    if (!publicKey || !signTransaction) {
      setError("Connect wallet to buy a listing.");
      return;
    }
    if (listing.sellerWallet === publicKey.toBase58()) {
      setError("You cannot buy your own listing.");
      return;
    }

    setBuyingId(listing.id);
    setMessage(null);
    setError(null);

    try {
      const payTo = state?.escrowEnabled && listing.escrow && state.escrowWallet
        ? new PublicKey(state.escrowWallet)
        : new PublicKey(listing.sellerWallet);

      const transaction = await buildSolTransferTransaction({
        connection,
        sender: publicKey,
        recipient: payTo,
        solAmount: listing.askPriceSol,
      });

      const signed = await signTransaction(transaction);
      const signature = await connection.sendRawTransaction(signed.serialize(), {
        skipPreflight: false,
      });
      await connection.confirmTransaction(signature, "confirmed");

      const response = await fetch("/api/stack-exchange/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: listing.id,
          buyerWallet: publicKey.toBase58(),
          paymentSignature: signature,
        }),
      });
      const json = (await response.json()) as { error?: string; message?: string };
      if (!response.ok) throw new Error(json.error ?? "Purchase verification failed");

      setMessage(json.message ?? "Purchase complete.");
      await loadMarket();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Purchase failed");
    } finally {
      setBuyingId(null);
    }
  };

  const cancelListing = async (listing: StackListing) => {
    if (!publicKey) return;
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/stack-exchange/listings", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: listing.id,
          sellerWallet: publicKey.toBase58(),
        }),
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(json.error ?? "Failed to cancel listing");
      setMessage(
        listing.escrow
          ? "Listing cancelled — tokens returned to your wallet."
          : "Listing cancelled.",
      );
      await loadMarket();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to cancel listing");
    } finally {
      setSubmitting(false);
    }
  };

  const isAntique = state?.tier === "antique";
  const borderClass = isAntique ? "border-amber-500/25 bg-amber-500/5" : "border-violet-500/25 bg-violet-500/5";
  const accentText = isAntique ? "text-amber-100" : "text-violet-100";
  const mutedText = isAntique ? "text-amber-100/70" : "text-violet-100/70";

  return (
    <div id="stack-exchange" className={cn("scroll-mt-24 rounded-xl border p-5", borderClass)}>
      <div className="flex items-start gap-3">
        {isAntique ? (
          <Tag className={cn("mt-0.5 h-5 w-5", "text-amber-300")} />
        ) : (
          <ShoppingBag className={cn("mt-0.5 h-5 w-5", "text-violet-300")} />
        )}
        <div className="flex-1">
          <h2 className={cn("text-lg font-semibold", accentText)}>Stack Exchange</h2>
          <p className={cn("mt-1 text-sm", mutedText)}>
            {state?.tierLabel ??
              "Fan exit lane — list coins from your stack for SOL without panic-selling the chart. Prices stay inside the RAP band."}
          </p>
          {state && (
            <p className="mt-2 text-xs text-zinc-500">
              RAP ≈ {state.rap.rapSolPerToken.toExponential(3)} SOL/token (
              {formatUsd(state.rap.rapUsdPerToken)}) · band {state.rapBand.minMultiple}×–
              {state.rapBand.maxMultiple}× · max {state.maxOpenListings} open listing
              {state.maxOpenListings === 1 ? "" : "s"}
              {state.escrowEnabled ? " · escrow on" : ""}
            </p>
          )}
        </div>
      </div>

      {loading ? (
        <div className="mt-4 flex items-center gap-2 text-sm text-zinc-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading Stack Exchange…
        </div>
      ) : !state?.unlocked ? (
        <div className="mt-4 rounded-lg border border-purple-900/25 bg-black/20 px-4 py-3 text-sm text-zinc-400">
          Stack Exchange opens{" "}
          {state?.daysUntilUnlock
            ? `in ${state.daysUntilUnlock} day${state.daysUntilUnlock === 1 ? "" : "s"}`
            : "one week after launch"}
          . Until then, stack on the pool — chart market is for traders, not panic exits.
        </div>
      ) : (
        <>
          {state.listings.length === 0 ? (
            <p className="mt-4 text-sm text-zinc-500">No open listings yet — be the first to list your stack.</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {state.listings.map((listing) => {
                const isMine = publicKey?.toBase58() === listing.sellerWallet;
                return (
                  <li
                    key={listing.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-purple-900/15 bg-black/20 px-3 py-2 text-sm"
                  >
                    <div>
                      <span className="font-mono text-zinc-200">
                        {Number(listing.tokenAmount).toLocaleString()} {symbol}
                      </span>
                      <span className="ml-2 text-violet-200">{listing.askPriceSol} SOL</span>
                      {listing.escrow && (
                        <span className="ml-2 text-[10px] uppercase tracking-wide text-emerald-400/80">
                          Escrow
                        </span>
                      )}
                      {listing.note && (
                        <span className="ml-2 text-xs text-zinc-500">{listing.note}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {isMine ? (
                        <button
                          type="button"
                          onClick={() => cancelListing(listing)}
                          disabled={submitting}
                          className="rounded-md border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
                        >
                          Cancel
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => buyListing(listing)}
                          disabled={!connected || buyingId === listing.id}
                          className="rounded-md bg-violet-500/20 px-2.5 py-1 text-xs font-medium text-violet-200 hover:bg-violet-500/30 disabled:opacity-60"
                        >
                          {buyingId === listing.id ? "Buying…" : "Buy with SOL"}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {!compact && (
            <>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <input
                  value={tokenAmount}
                  onChange={(e) => setTokenAmount(e.target.value.replace(/\D/g, ""))}
                  placeholder="Tokens to list"
                  className="rounded-lg border border-purple-900/20 bg-zinc-950 px-3 py-2 text-sm"
                />
                <input
                  value={askPriceSol}
                  onChange={(e) => setAskPriceSol(e.target.value)}
                  placeholder="Total ask (SOL)"
                  className="rounded-lg border border-purple-900/20 bg-zinc-950 px-3 py-2 text-sm"
                />
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Note (optional)"
                  className="rounded-lg border border-purple-900/20 bg-zinc-950 px-3 py-2 text-sm sm:col-span-3"
                />
              </div>
              {impliedBand && (
                <p
                  className={cn(
                    "mt-2 text-xs",
                    impliedBand.ok ? "text-emerald-400" : "text-rose-400",
                  )}
                >
                  Implied {impliedBand.perToken.toExponential(3)} SOL/token · allowed{" "}
                  {impliedBand.min.toExponential(3)}–{impliedBand.max.toExponential(3)}
                </p>
              )}
              <button
                type="button"
                onClick={postListing}
                disabled={submitting || !connected}
                className="mt-3 rounded-lg bg-violet-500/20 px-4 py-2 text-sm font-medium text-violet-100 transition hover:bg-violet-500/30 disabled:opacity-60"
              >
                {submitting
                  ? state.escrowEnabled
                    ? "Depositing & listing…"
                    : "Posting…"
                  : "List from my stack"}
              </button>
              <p className="mt-2 text-xs text-zinc-500">
                {state.escrowEnabled
                  ? "Tokens go into escrow when you list. Buyers pay SOL — you get paid and they get tokens automatically."
                  : "Buyers pay SOL on-chain. You send tokens to the buyer after payment."}
                {" "}Graduated coins unlock full Stack Exchange (more listings, wider RAP band).
              </p>
            </>
          )}
        </>
      )}

      {message && <p className="mt-3 text-xs text-emerald-300">{message}</p>}
      {error && <p className="mt-3 text-xs text-rose-300">{error}</p>}
    </div>
  );
}

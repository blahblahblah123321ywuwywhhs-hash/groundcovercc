"use client";

import { useCallback, useEffect, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { Loader2, Tag } from "lucide-react";
import { formatUsd } from "@/lib/format";
import type { AntiqueOffer } from "@/lib/launch/antique-offers-store";

interface AntiqueMarketPanelProps {
  mint: string;
  symbol: string;
  referencePriceUsd: number;
}

export function AntiqueMarketPanel({ mint, symbol, referencePriceUsd }: AntiqueMarketPanelProps) {
  const { publicKey } = useWallet();
  const [offers, setOffers] = useState<AntiqueOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [tokenAmount, setTokenAmount] = useState("");
  const [askPriceSol, setAskPriceSol] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadOffers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/antique/offers?mint=${encodeURIComponent(mint)}`);
      const json = (await response.json()) as { offers?: AntiqueOffer[] };
      if (response.ok) setOffers(json.offers ?? []);
    } finally {
      setLoading(false);
    }
  }, [mint]);

  useEffect(() => {
    loadOffers();
  }, [loadOffers]);

  const postOffer = async () => {
    if (!publicKey) {
      setMessage("Connect wallet to list an antique offer.");
      return;
    }

    const sol = Number(askPriceSol);
    if (!tokenAmount || !Number.isFinite(sol) || sol <= 0) {
      setMessage("Enter token amount and ask price in SOL.");
      return;
    }

    setSubmitting(true);
    setMessage(null);
    try {
      const response = await fetch("/api/antique/offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mint,
          sellerWallet: publicKey.toBase58(),
          tokenAmount,
          askPriceSol: sol,
          note: note.trim() || undefined,
        }),
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(json.error ?? "Failed to post offer");
      setTokenAmount("");
      setAskPriceSol("");
      setNote("");
      setMessage("Offer posted — settle P2P off-platform for v1.");
      await loadOffers();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to post offer");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-5">
      <div className="flex items-start gap-3">
        <Tag className="mt-0.5 h-5 w-5 text-amber-300" />
        <div className="flex-1">
          <h2 className="text-lg font-semibold text-amber-100">Antique market</h2>
          <p className="mt-1 text-sm text-amber-100/70">
            Genesis {symbol} — reference price frozen at {formatUsd(referencePriceUsd)}. Collector
            offers are peer-to-peer (not Jupiter).
          </p>
        </div>
      </div>

      {loading ? (
        <div className="mt-4 flex items-center gap-2 text-sm text-zinc-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading offers…
        </div>
      ) : offers.length === 0 ? (
        <p className="mt-4 text-sm text-zinc-500">No open antique offers yet.</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {offers.map((offer) => (
            <li
              key={offer.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/15 bg-black/20 px-3 py-2 text-sm"
            >
              <span className="font-mono text-zinc-200">
                {Number(offer.tokenAmount).toLocaleString()} {symbol}
              </span>
              <span className="text-amber-200">{offer.askPriceSol} SOL ask</span>
              {offer.note && <span className="text-xs text-zinc-500">{offer.note}</span>}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <input
          value={tokenAmount}
          onChange={(e) => setTokenAmount(e.target.value.replace(/\D/g, ""))}
          placeholder="Token amount"
          className="rounded-lg border border-amber-500/20 bg-zinc-950 px-3 py-2 text-sm"
        />
        <input
          value={askPriceSol}
          onChange={(e) => setAskPriceSol(e.target.value)}
          placeholder="Ask (SOL)"
          className="rounded-lg border border-amber-500/20 bg-zinc-950 px-3 py-2 text-sm"
        />
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Note (optional)"
          className="rounded-lg border border-amber-500/20 bg-zinc-950 px-3 py-2 text-sm sm:col-span-3"
        />
      </div>
      <button
        type="button"
        onClick={postOffer}
        disabled={submitting}
        className="mt-3 rounded-lg bg-amber-500/20 px-4 py-2 text-sm font-medium text-amber-100 transition hover:bg-amber-500/30 disabled:opacity-60"
      >
        {submitting ? "Posting…" : "List antique offer"}
      </button>
      {message && <p className="mt-2 text-xs text-amber-200/80">{message}</p>}
    </div>
  );
}

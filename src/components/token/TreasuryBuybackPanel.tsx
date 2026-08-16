"use client";

import { useCallback, useEffect, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { Loader2, PiggyBank } from "lucide-react";
import type { BuybackRecord } from "@/lib/launch/buyback-store";

interface TreasuryBuybackPanelProps {
  mint: string;
  symbol: string;
  unlocked: boolean;
}

export function TreasuryBuybackPanel({ mint, symbol, unlocked }: TreasuryBuybackPanelProps) {
  const { publicKey } = useWallet();
  const [records, setRecords] = useState<BuybackRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [solAmount, setSolAmount] = useState("0.5");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/launch/buyback?mint=${encodeURIComponent(mint)}`);
      const json = (await response.json()) as { records?: BuybackRecord[] };
      if (response.ok) setRecords(json.records ?? []);
    } finally {
      setLoading(false);
    }
  }, [mint]);

  useEffect(() => {
    if (unlocked) load();
  }, [load, unlocked]);

  if (!unlocked) return null;

  const planBuyback = async () => {
    if (!publicKey) {
      setMessage("Connect your artist wallet.");
      return;
    }

    const sol = Number(solAmount);
    if (!Number.isFinite(sol) || sol <= 0) {
      setMessage("Enter a valid SOL amount.");
      return;
    }

    setSubmitting(true);
    setMessage(null);
    try {
      const response = await fetch("/api/launch/buyback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mint,
          artistWallet: publicKey.toBase58(),
          solAmount: sol,
          note: note.trim() || undefined,
        }),
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(json.error ?? "Failed to record buyback");
      setMessage("Buyback plan logged. Execute the market buy from your treasury wallet.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to plan buyback");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-5">
      <div className="flex items-start gap-3">
        <PiggyBank className="mt-0.5 h-5 w-5 text-emerald-300" />
        <div>
          <h2 className="text-lg font-semibold text-emerald-100">Treasury buyback</h2>
          <p className="mt-1 text-sm text-emerald-100/70">
            Unlocked at DrakeCoin graduation. Use SOL (fees, merch, or treasury) to buy {symbol} from
            the open market — support on red days without dumping your vesting allocation.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="mt-4 flex items-center gap-2 text-sm text-zinc-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading plans…
        </div>
      ) : records.length > 0 ? (
        <ul className="mt-4 space-y-2 text-sm">
          {records.slice(0, 5).map((row) => (
            <li key={row.id} className="rounded-lg border border-emerald-500/15 px-3 py-2 text-zinc-300">
              {row.solAmount} SOL · {row.status}
              {row.note ? ` — ${row.note}` : ""}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <input
          value={solAmount}
          onChange={(e) => setSolAmount(e.target.value)}
          className="w-32 rounded-lg border border-emerald-500/20 bg-zinc-950 px-3 py-2 text-sm"
        />
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Note"
          className="min-w-[160px] flex-1 rounded-lg border border-emerald-500/20 bg-zinc-950 px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={planBuyback}
          disabled={submitting}
          className="rounded-lg bg-emerald-500/20 px-4 py-2 text-sm font-medium text-emerald-100 hover:bg-emerald-500/30 disabled:opacity-60"
        >
          {submitting ? "Saving…" : "Log buyback plan"}
        </button>
      </div>
      {message && <p className="mt-2 text-xs text-emerald-200/80">{message}</p>}
    </div>
  );
}

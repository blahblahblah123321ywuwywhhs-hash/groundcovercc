"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import type { ArtistFeeAccrualSummary } from "@/lib/launch/graduation-fee-ledger";
import { shortenAddress } from "@/lib/format";

function lamportsToSol(lamports: number): string {
  return (lamports / 1e9).toFixed(6);
}

export function GraduationFeesPanel() {
  const [summaries, setSummaries] = useState<ArtistFeeAccrualSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [payingWallet, setPayingWallet] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/graduation-fees");
      const json = (await response.json()) as { summaries?: ArtistFeeAccrualSummary[] };
      if (response.ok) setSummaries(json.summaries ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markPaid = async (artistWallet: string) => {
    setPayingWallet(artistWallet);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/graduation-fees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ artistWallet, payoutRef: `manual-${Date.now()}` }),
      });
      const json = (await response.json()) as { markedPaid?: number; error?: string };
      if (!response.ok) throw new Error(json.error ?? "Payout failed");
      setMessage(`Marked ${json.markedPaid ?? 0} accrual(s) paid for ${shortenAddress(artistWallet)}.`);
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Payout failed");
    } finally {
      setPayingWallet(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-zinc-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading graduation fee accruals…
      </div>
    );
  }

  if (summaries.length === 0) {
    return (
      <p className="text-sm text-zinc-500">
        No unpaid graduation birthday fees. Artist share accrues during the 90-day window after
        DrakeCoin graduation.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-zinc-400">
        On-chain swap fees land in <code className="text-zinc-300">PLATFORM_FEE_WALLET</code>.
        Send the artist share from that wallet, then mark paid here.
      </p>
      <div className="overflow-x-auto rounded-xl border border-purple-900/25">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-purple-900/25 bg-zinc-900/40 text-xs uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-3">Artist wallet</th>
              <th className="px-4 py-3">Unpaid (SOL)</th>
              <th className="px-4 py-3">Accruals</th>
              <th className="px-4 py-3">Mints</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {summaries.map((row) => (
              <tr key={row.artistWallet} className="border-b border-purple-900/15">
                <td className="px-4 py-3 font-mono text-xs text-zinc-300">
                  {shortenAddress(row.artistWallet)}
                </td>
                <td className="px-4 py-3 text-emerald-300">{lamportsToSol(row.unpaidLamports)}</td>
                <td className="px-4 py-3 text-zinc-400">{row.accrualCount}</td>
                <td className="px-4 py-3 text-xs text-zinc-500">{row.mints.length}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => markPaid(row.artistWallet)}
                    disabled={payingWallet === row.artistWallet}
                    className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-60"
                  >
                    {payingWallet === row.artistWallet ? "Saving…" : "Mark paid"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {message && <p className="text-sm text-emerald-300">{message}</p>}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Clock, Gavel, Loader2, Music2 } from "lucide-react";
import { BeatDropComposer } from "@/components/snippets/BeatDropComposer";
import { formatCountdown } from "@/lib/premiere/countdown";
import type { BeatSnippetPublic } from "@/lib/snippets/types";
import { cn } from "@/lib/utils";

export function BeatDropsBoard() {
  const { data: session } = useSession();
  const isDev = session?.user?.mode === "dev";
  const canUpload =
    isDev &&
    Boolean(session?.user?.rapDevApproved) &&
    (Boolean(session?.user?.isAdmin) || session?.user?.creatorRole === "producer");
  const [snippets, setSnippets] = useState<BeatSnippetPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(Date.now());

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/snippets");
      const json = (await response.json()) as { snippets?: BeatSnippetPublic[] };
      if (response.ok) setSnippets(json.snippets ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const liveSnippets = useMemo(
    () => snippets.filter((snippet) => snippet.status === "live" && snippet.biddingEndsAt > now),
    [now, snippets],
  );

  const closedSnippets = useMemo(
    () => snippets.filter((snippet) => snippet.status === "closed" || snippet.biddingEndsAt <= now),
    [now, snippets],
  );

  return (
    <div className="space-y-6">
      {canUpload && <BeatDropComposer onCreated={refresh} />}

      {isDev && !canUpload && (
        <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] px-4 py-3 text-sm text-zinc-500">
          Beat drop uploads unlock after producer verification is approved.
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-zinc-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          Loading beat drops…
        </div>
      ) : snippets.length === 0 ? (
        <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-10 text-center">
          <Music2 className="mx-auto mb-3 h-8 w-8 text-violet-400" />
          <p className="text-sm text-zinc-400">No beat drops yet.</p>
          {isDev ? (
            <p className="mt-2 text-xs text-zinc-500">
              Upload your first unreleased snippet above.
            </p>
          ) : (
            <p className="mt-2 text-xs text-zinc-500">
              Follow Rap Devs — beat drops land here when they publish.
            </p>
          )}
        </div>
      ) : (
        <>
          {liveSnippets.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-zinc-200">Live bidding</h2>
              <div className="grid gap-4 lg:grid-cols-2">
                {liveSnippets.map((snippet) => (
                  <SnippetCard key={snippet.id} snippet={snippet} now={now} onBid={refresh} />
                ))}
              </div>
            </section>
          )}

          {closedSnippets.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-zinc-200">Closed beat drops</h2>
              <div className="grid gap-4 lg:grid-cols-2">
                {closedSnippets.map((snippet) => (
                  <SnippetCard key={snippet.id} snippet={snippet} now={now} onBid={refresh} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function SnippetCard({
  snippet,
  now,
  onBid,
}: {
  snippet: BeatSnippetPublic;
  now: number;
  onBid: () => void;
}) {
  const { data: session, status } = useSession();
  const [bidAmount, setBidAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const isLive = snippet.status === "live" && snippet.biddingEndsAt > now;
  const minBid = Math.max(snippet.topBidSol + 0.01, 0.01);

  const placeBid = async () => {
    setError(null);
    setMessage(null);

    if (status !== "authenticated") {
      setError("Log in to place a bid.");
      return;
    }

    const amount = Number(bidAmount);
    if (!Number.isFinite(amount) || amount < minBid) {
      setError(`Enter at least ${minBid.toFixed(2)} SOL.`);
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(`/api/snippets/${snippet.id}/bids`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountSol: amount }),
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(json.error ?? "Bid failed.");

      setMessage(`Bid placed: ${amount.toFixed(2)} SOL`);
      setBidAmount("");
      onBid();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bid failed.");
    } finally {
      setBusy(false);
    }
  };

  const artistLabel = snippet.artistUsername
    ? `@${snippet.artistUsername}`
    : snippet.artistName;

  return (
    <article className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wide",
                snippet.kind === "beat"
                  ? "bg-violet-500/15 text-violet-300"
                  : "bg-amber-500/15 text-amber-300",
              )}
            >
              {snippet.kind}
            </span>
            {isLive ? (
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] uppercase tracking-wide text-emerald-300">
                Live
              </span>
            ) : (
              <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] uppercase tracking-wide text-zinc-500">
                Closed
              </span>
            )}
          </div>
          <h3 className="text-base font-semibold text-zinc-100">{snippet.title}</h3>
          {snippet.artistUsername ? (
            <Link
              href={`/profile/${snippet.artistUsername}`}
              className="text-sm text-violet-300 hover:underline"
            >
              {artistLabel}
            </Link>
          ) : (
            <p className="text-sm text-violet-300">{artistLabel}</p>
          )}
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-wide text-zinc-500">Top bid</p>
          <p className="font-mono text-lg text-zinc-100">
            {snippet.topBidSol > 0 ? `${snippet.topBidSol.toFixed(2)} SOL` : "—"}
          </p>
          <p className="text-xs text-zinc-500">{snippet.bidCount} bid{snippet.bidCount === 1 ? "" : "s"}</p>
        </div>
      </div>

      {snippet.description && (
        <p className="mb-3 text-sm text-zinc-400">{snippet.description}</p>
      )}

      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio controls src={snippet.audioDataUrl} className="mb-3 w-full" preload="metadata" />

      <div className="mb-3 flex items-center gap-2 text-xs text-zinc-500">
        <Clock className="h-3.5 w-3.5" />
        {isLive ? (
          <span>Bidding ends in {formatCountdown(snippet.biddingEndsAt, now)}</span>
        ) : (
          <span>Bidding closed</span>
        )}
      </div>

      {isLive && (
        <div className="space-y-2 border-t border-purple-900/20 pt-3">
          <label className="block text-xs text-zinc-500">
            Your bid (SOL) — min {minBid.toFixed(2)}
            <input
              value={bidAmount}
              onChange={(event) => setBidAmount(event.target.value)}
              inputMode="decimal"
              placeholder={minBid.toFixed(2)}
              className="mt-1 w-full rounded-lg border border-purple-900/30 bg-zinc-900/60 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-violet-500/40"
            />
          </label>
          {error && <p className="text-xs text-rose-400">{error}</p>}
          {message && <p className="text-xs text-emerald-400">{message}</p>}
          <button
            type="button"
            onClick={placeBid}
            disabled={busy || session?.user?.id === snippet.artistUserId}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-violet-500 py-2.5 text-sm font-semibold text-black transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Gavel className="h-4 w-4" />}
            {session?.user?.id === snippet.artistUserId ? "Your beat drop" : "Place bid"}
          </button>
        </div>
      )}
    </article>
  );
}

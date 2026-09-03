"use client";

import { ExternalLink, Shield, TrendingUp, Wallet } from "lucide-react";
import { formatUsd } from "@/lib/format";
import {
  fanBuyButtonLabel,
  fanChangeLabel,
  fanSellButtonLabel,
  isRedDay,
} from "@/lib/experience/fan-copy";
import {
  buildDexScreenerUrl,
  buildJupiterSwapUrl,
  getAppServerUrl,
  openExternalUrl,
} from "@/lib/native/platform";
import type { TrustReport } from "@/lib/launch/trust";
import type { TokenDetail } from "@/lib/types";
import Link from "next/link";

interface CompanionSwapPanelProps {
  token: TokenDetail;
  trust?: TrustReport;
}

export function CompanionSwapPanel({ token, trust }: CompanionSwapPanelProps) {
  const openBuy = () => openExternalUrl(buildJupiterSwapUrl(token.address));
  const openSell = () => openExternalUrl(buildJupiterSwapUrl(token.address));
  const openChart = () => openExternalUrl(buildDexScreenerUrl(token.poolAddress));
  const openWebTerminal = () =>
    openExternalUrl(`${getAppServerUrl()}/token/${token.poolAddress}?side=buy`);

  return (
    <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-zinc-100">Support this artist</h3>
        <Shield className="h-4 w-4 text-violet-400" />
      </div>

      <p className="mb-4 text-xs leading-relaxed text-zinc-500">
        Opens in Phantom + Jupiter. Most fans start small (0.05–0.25 SOL) — like merch money,
        not your whole wallet.
      </p>

      {isRedDay(token.priceChange24h) && (
        <div className="mb-4 rounded-lg border border-sky-500/20 bg-sky-500/5 px-3 py-2.5 text-xs leading-relaxed text-sky-100/90">
          {fanChangeLabel(token.priceChange24h)} — normal for artist coins. You don&apos;t have to
          cash out on a red day.
        </div>
      )}

      {trust && trust.level === "unverified" && (
        <div className="mb-4 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2.5 text-xs leading-relaxed text-rose-200">
          Fans can only stack verified artist launches on GroundCover.
        </div>
      )}

      {trust && trust.level === "caution" && (
        <div className="mb-4 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2.5 text-xs leading-relaxed text-amber-100/90">
          Read the safety check above before you stack.
        </div>
      )}

      <div className="mb-4 rounded-lg border border-purple-900/25 bg-zinc-900/30 p-3 text-xs">
        <div className="flex justify-between text-zinc-400">
          <span>Price now</span>
          <span className="font-mono text-zinc-200">{formatUsd(token.priceUsd)}</span>
        </div>
        <div className="mt-2 flex justify-between text-zinc-500">
          <span>Today</span>
          <span className="text-zinc-300">{fanChangeLabel(token.priceChange24h)}</span>
        </div>
      </div>

      <div className="space-y-2">
        <button
          type="button"
          onClick={openBuy}
          disabled={trust?.level === "unverified" || trust?.level === "caution"}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-violet-500 py-3.5 text-sm font-semibold text-black transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <TrendingUp className="h-4 w-4" />
          {fanBuyButtonLabel(token.symbol)}
        </button>
        <button
          type="button"
          onClick={openSell}
          disabled={isRedDay(token.priceChange24h)}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/70 py-3 text-sm font-semibold text-zinc-300 transition hover:border-zinc-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Wallet className="h-4 w-4" />
          {isRedDay(token.priceChange24h) ? "Cooling off — hold" : fanSellButtonLabel(token.symbol)}
        </button>
        <button
          type="button"
          onClick={openChart}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/70 py-2.5 text-sm text-zinc-300 transition hover:border-violet-500/30"
        >
          <ExternalLink className="h-4 w-4" />
          View chart
        </button>
        <Link
          href="/demo"
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-sky-500/25 py-2.5 text-xs text-sky-300/90 transition hover:bg-sky-500/10"
        >
          Try practice mode first
        </Link>
      </div>
    </div>
  );
}

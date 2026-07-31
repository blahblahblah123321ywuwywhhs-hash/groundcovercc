"use client";

import { ExternalLink, Shield, TrendingDown, TrendingUp } from "lucide-react";
import { formatUsd } from "@/lib/format";
import {
  buildDexScreenerUrl,
  buildJupiterSwapUrl,
  getAppServerUrl,
  openExternalUrl,
} from "@/lib/native/platform";
import type { TrustReport } from "@/lib/launch/trust";
import type { TokenDetail } from "@/lib/types";

interface CompanionSwapPanelProps {
  token: TokenDetail;
  trust?: TrustReport;
}

export function CompanionSwapPanel({ token, trust }: CompanionSwapPanelProps) {
  const openBuy = () => openExternalUrl(buildJupiterSwapUrl(token.address));
  const openChart = () => openExternalUrl(buildDexScreenerUrl(token.poolAddress));
  const openWebTerminal = () =>
    openExternalUrl(`${getAppServerUrl()}/token/${token.poolAddress}?side=buy`);

  return (
    <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-zinc-100">Trade externally</h3>
        <Shield className="h-4 w-4 text-violet-400" />
      </div>

      <p className="mb-4 text-xs leading-relaxed text-zinc-500">
        The iOS companion app shows discovery, trust checks, and your vault. Swaps open in
        Phantom/Jupiter so the app stays App Store–compliant.
      </p>

      {trust && trust.level !== "verified" && (
        <div className="mb-4 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2.5 text-xs leading-relaxed text-amber-100/90">
          Review the safety checklist before trading in an external wallet.
        </div>
      )}

      <div className="mb-4 rounded-lg border border-purple-900/25 bg-zinc-900/30 p-3 text-xs">
        <div className="flex justify-between text-zinc-400">
          <span>Token price</span>
          <span className="font-mono text-zinc-200">{formatUsd(token.priceUsd)}</span>
        </div>
        <div className="mt-2 flex justify-between text-zinc-400">
          <span>24h liquidity</span>
          <span className="font-mono text-zinc-200">{formatUsd(token.liquidityUsd, true)}</span>
        </div>
      </div>

      <div className="space-y-2">
        <button
          type="button"
          onClick={openBuy}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-violet-500 py-3 text-sm font-semibold text-black transition hover:bg-violet-400"
        >
          <TrendingUp className="h-4 w-4" />
          Buy in Jupiter
        </button>
        <button
          type="button"
          onClick={openBuy}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 py-3 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/15"
        >
          <TrendingDown className="h-4 w-4" />
          Sell in Jupiter
        </button>
        <button
          type="button"
          onClick={openChart}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/70 py-2.5 text-sm text-zinc-300 transition hover:border-violet-500/30"
        >
          <ExternalLink className="h-4 w-4" />
          View on DexScreener
        </button>
        <button
          type="button"
          onClick={openWebTerminal}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-purple-900/30 py-2.5 text-xs text-zinc-500 transition hover:text-zinc-300"
        >
          Open full web terminal in browser
        </button>
      </div>
    </div>
  );
}

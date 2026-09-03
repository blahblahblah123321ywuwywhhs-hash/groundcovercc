"use client";

import Link from "next/link";
import { Layers, LineChart, ShieldCheck } from "lucide-react";

export function HoardMarketIntroBanner() {
  return (
    <div className="mx-4 mb-1 rounded-xl border border-violet-500/20 bg-gradient-to-br from-violet-500/8 via-[#0a0a0f] to-[#0a0a0f] p-4 lg:mx-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-violet-500/15 p-2 text-violet-300">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-zinc-100">Stack market — verified artists only</p>
            <p className="mt-1 max-w-lg text-xs leading-relaxed text-zinc-500">
              Fans stack small amounts like merch. Degens hypertrade on{" "}
              <span className="inline-flex items-center gap-0.5 text-amber-300/90">
                <LineChart className="inline h-3 w-3" />
                chart market
              </span>{" "}
              inside each coin — fan caps stop them from wrecking your entry price.
            </p>
            <div className="mt-2 flex flex-wrap gap-2 text-[10px] text-zinc-500">
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-800/80 px-2 py-0.5">
                <Layers className="h-3 w-3 text-violet-400" />
                0.05–0.5 SOL stacks
              </span>
              <span className="rounded-full bg-zinc-800/80 px-2 py-0.5">Verified launches</span>
              <span className="rounded-full bg-zinc-800/80 px-2 py-0.5">Impact limits</span>
            </div>
          </div>
        </div>
        <Link
          href="/demo"
          className="inline-flex shrink-0 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/20"
        >
          Practice first
        </Link>
      </div>
    </div>
  );
}

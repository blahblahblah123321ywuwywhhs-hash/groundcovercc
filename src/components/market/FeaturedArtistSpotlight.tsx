"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import { formatUsd } from "@/lib/format";
import type { TokenRow } from "@/lib/types";

interface FeaturedArtistSpotlightProps {
  token: TokenRow | null;
}

export function FeaturedArtistSpotlight({ token }: FeaturedArtistSpotlightProps) {
  if (!token) return null;

  return (
    <div className="mx-4 mb-2 rounded-xl border border-violet-500/20 bg-violet-500/5 px-4 py-3 lg:mx-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" />
          <div>
            <p className="text-xs font-semibold text-violet-100">
              Spotlight · {token.name}{" "}
              <span className="font-normal text-zinc-400">({token.symbol})</span>
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              {formatUsd(token.marketCapUsd, true)} MC · stack lane default for new fans
            </p>
          </div>
        </div>
        <Link
          href={`/token/${token.poolAddress}?lane=stack`}
          className="rounded-lg bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-200 ring-1 ring-violet-500/30 hover:bg-violet-500/25"
        >
          Stack {token.symbol}
        </Link>
      </div>
    </div>
  );
}

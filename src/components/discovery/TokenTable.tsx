"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import { formatAge, formatPercent, formatUsd, shortenAddress } from "@/lib/format";
import type { TokenRow } from "@/lib/types";
import { cn, percentColor } from "@/lib/utils";

interface TokenTableProps {
  tokens: TokenRow[];
  loading?: boolean;
  onRefresh?: () => void;
  emptyMessage?: string;
}

export function TokenTable({ tokens, loading, onRefresh, emptyMessage }: TokenTableProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-purple-900/25 bg-[#0a0a0f]">
      <div className="flex items-center justify-between border-b border-purple-900/25 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">Verified Launches</h2>
          <p className="text-xs text-zinc-500">{tokens.length} pairs tracked</p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-purple-900/30 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-purple-800/40 hover:text-zinc-100 disabled:opacity-50"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          Refresh
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-purple-900/25 bg-zinc-900/40 text-[11px] uppercase tracking-wider text-zinc-500">
            <tr>
              <th className="px-4 py-3 font-medium">Token</th>
              <th className="px-4 py-3 font-medium">Price</th>
              <th className="px-4 py-3 font-medium">24h</th>
              <th className="px-4 py-3 font-medium">MCap</th>
              <th className="px-4 py-3 font-medium">Volume</th>
              <th className="px-4 py-3 font-medium">Liquidity</th>
              <th className="px-4 py-3 font-medium">Age</th>
              <th className="px-4 py-3 font-medium">Txns</th>
              <th className="px-4 py-3 font-medium" />
            </tr>
          </thead>
          <tbody>
            {tokens.map((token) => (
              <tr
                key={token.id}
                className="border-b border-zinc-900/80 transition hover:bg-zinc-900/40"
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="relative h-9 w-9 overflow-hidden rounded-full bg-zinc-800">
                      {token.imageUrl ? (
                        <Image
                          src={token.imageUrl}
                          alt={token.symbol}
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-zinc-400">
                          {token.symbol.slice(0, 2)}
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-zinc-100">{token.symbol}</p>
                      <p className="text-xs text-zinc-500">
                        {token.name} · {shortenAddress(token.address)}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-zinc-200">
                  {formatUsd(token.priceUsd)}
                </td>
                <td className={cn("px-4 py-3 font-mono", percentColor(token.priceChange24h))}>
                  {formatPercent(token.priceChange24h)}
                </td>
                <td className="px-4 py-3 font-mono text-zinc-300">
                  {formatUsd(token.marketCapUsd, true)}
                </td>
                <td className="px-4 py-3 font-mono text-zinc-300">
                  {formatUsd(token.volume24hUsd, true)}
                </td>
                <td className="px-4 py-3 font-mono text-zinc-300">
                  {formatUsd(token.liquidityUsd, true)}
                </td>
                <td className="px-4 py-3 text-zinc-400">{formatAge(token.ageMinutes)}</td>
                <td className="px-4 py-3 font-mono text-zinc-400">{token.txns24h}</td>
                <td className="px-4 py-3">
                  <Link
                    href={`/token/${token.poolAddress}`}
                    className="inline-flex items-center gap-1 rounded-md border border-violet-500/20 bg-violet-500/10 px-2.5 py-1 text-xs font-medium text-violet-300 transition hover:bg-violet-500/20"
                  >
                    Trade
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </td>
              </tr>
            ))}

            {!loading && tokens.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-12 text-center text-zinc-500">
                  {emptyMessage ?? "No tokens found."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { Gift, Layers, ShoppingBag, TrendingUp, Wallet } from "lucide-react";
import { fanChangeLabel, fanSellButtonLabel, isCoolingOff } from "@/lib/experience/fan-copy";
import { formatUsd } from "@/lib/format";
import type { WalletHolding } from "@/lib/vault/types";
import { cn } from "@/lib/utils";

interface VaultTokenCardProps {
  holding: WalletHolding;
  fanMode?: boolean;
}

export function VaultTokenCard({ holding, fanMode = false }: VaultTokenCardProps) {
  const blocks = Math.min(8, Math.max(1, Math.ceil(Math.log10(holding.balance + 1))));
  const cooling =
    fanMode && holding.priceChange24h != null && isCoolingOff(holding.priceChange24h);

  const exchange = holding.stackExchange;
  const exchangeHref = `/token/${holding.poolAddress}#stack-exchange`;
  const exchangeLabel = !exchange?.available
    ? null
    : exchange.unlocked
      ? fanMode
        ? "List on Exchange"
        : "Stack Exchange"
      : exchange.daysUntilUnlock > 0
        ? `Exchange in ${exchange.daysUntilUnlock}d`
        : "Stack Exchange";

  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-xl border bg-[#0a0a0f] p-4 transition",
        cooling
          ? "border-sky-500/20 hover:border-sky-500/30"
          : "border-purple-900/25 hover:border-violet-500/30",
      )}
    >
      <div
        className={cn(
          "absolute inset-x-0 top-0 h-1 bg-gradient-to-r to-transparent",
          cooling ? "from-sky-500/70 via-sky-400/30" : "from-violet-500/80 via-purple-400/40",
        )}
      />

      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative h-11 w-11 overflow-hidden rounded-lg bg-zinc-900 ring-1 ring-purple-900/30">
            {holding.imageUrl ? (
              <Image
                src={holding.imageUrl}
                alt={holding.symbol}
                fill
                className="object-cover"
                unoptimized
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm font-semibold text-violet-300">
                {holding.symbol.slice(0, 2)}
              </div>
            )}
          </div>
          <div>
            <p className="text-sm font-semibold text-zinc-100">{holding.symbol}</p>
            <p className="text-xs text-zinc-500">{holding.name}</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/10 px-2 py-0.5 text-[10px] uppercase tracking-wide text-violet-300">
          <Layers className="h-3 w-3" />
          {fanMode ? "Stacked" : "Hoard"}
        </span>
      </div>

      {cooling && (
        <p className="mb-3 rounded-lg border border-sky-500/15 bg-sky-500/5 px-2.5 py-2 text-[11px] leading-relaxed text-sky-100/85">
          {fanChangeLabel(holding.priceChange24h ?? 0)} — still your stack. No need to panic sell.
        </p>
      )}

      <div className="mb-4 flex items-end gap-1">
        {Array.from({ length: blocks }).map((_, index) => (
          <span
            key={index}
            className={cn(
              "w-2 rounded-sm bg-gradient-to-t",
              cooling ? "from-sky-600/70 to-sky-400/40" : "from-violet-600/80 to-violet-400/50",
            )}
            style={{ height: `${12 + index * 6}px` }}
          />
        ))}
      </div>

      <div className="mb-4">
        <p className="text-[10px] uppercase tracking-wide text-zinc-500">Your stack</p>
        <p className="font-mono text-2xl font-semibold text-zinc-100">
          {holding.balance.toLocaleString(undefined, { maximumFractionDigits: 4 })}
        </p>
        <p className={cn("text-xs", cooling ? "text-zinc-400" : "text-zinc-500")}>
          {holding.valueUsd != null ? formatUsd(holding.valueUsd) : "Value updates on token page"}
          {fanMode && holding.priceChange24h != null && (
            <span className="ml-2 text-zinc-500">· {fanChangeLabel(holding.priceChange24h)}</span>
          )}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Link
          href={`/token/${holding.poolAddress}?tab=send`}
          className="inline-flex items-center justify-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20"
        >
          <Gift className="h-3.5 w-3.5" />
          Send
        </Link>
        <Link
          href={`/token/${holding.poolAddress}?lane=stack`}
          className="inline-flex items-center justify-center gap-1 rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-2 text-xs font-medium text-violet-200 transition hover:bg-violet-500/20"
        >
          <TrendingUp className="h-3.5 w-3.5" />
          {fanMode ? "Stack" : "Buy"}
        </Link>
        <Link
          href={
            fanMode && exchange?.unlocked
              ? `/token/${holding.poolAddress}#stack-exchange`
              : `/token/${holding.poolAddress}?lane=stack&side=sell`
          }
          className={cn(
            "inline-flex items-center justify-center gap-1 rounded-lg border px-3 py-2 text-xs font-medium transition",
            fanMode
              ? "border-purple-900/30 bg-zinc-900/70 text-zinc-300 hover:border-zinc-600"
              : "border-purple-900/30 bg-zinc-900/70 text-zinc-300 hover:border-rose-500/30 hover:text-rose-200",
          )}
          title={fanMode ? fanSellButtonLabel(holding.symbol) : undefined}
        >
          <Wallet className="h-3.5 w-3.5" />
          {fanMode ? "Cash out" : "Sell"}
        </Link>
      </div>

      {exchangeLabel && (
        <Link
          href={exchangeHref}
          className={cn(
            "mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold transition",
            exchange?.unlocked
              ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-100 hover:bg-emerald-500/20"
              : "border-violet-500/30 bg-violet-500/10 text-violet-200 hover:bg-violet-500/20",
          )}
        >
          <ShoppingBag className="h-4 w-4" />
          {exchangeLabel}
        </Link>
      )}
    </div>
  );
}

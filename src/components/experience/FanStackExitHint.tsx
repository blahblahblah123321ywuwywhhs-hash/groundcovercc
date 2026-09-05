"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";

interface FanStackExitHintProps {
  symbol: string;
  poolAddress: string;
  stackExchangeUnlocked?: boolean;
  daysUntilUnlock?: number;
  variant?: "inline" | "banner";
  className?: string;
}

export function FanStackExitHint({
  symbol,
  poolAddress,
  stackExchangeUnlocked = false,
  daysUntilUnlock = 0,
  variant = "inline",
  className,
}: FanStackExitHintProps) {
  const href = `/token/${poolAddress}#stack-exchange`;

  const copy = stackExchangeUnlocked
    ? `Cooling off or want out without chart panic? List ${symbol} on Stack Exchange — fan-priced resale, not a degen dump.`
    : daysUntilUnlock > 0
      ? `Stack Exchange opens in ${daysUntilUnlock} day${daysUntilUnlock === 1 ? "" : "s"} — the calmer way to resell ${symbol} without staring at the chart.`
      : `Stack Exchange is the fan exit lane — list ${symbol} at a fair band instead of panic-selling the chart.`;

  if (variant === "banner") {
    return (
      <div
        className={cn(
          "rounded-lg border border-sky-500/20 bg-sky-500/5 px-3 py-2.5 text-xs leading-relaxed text-sky-100/90",
          className,
        )}
      >
        <div className="flex items-start gap-2">
          <ShoppingBag className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300" />
          <p>
            {copy}{" "}
            <Link href={href} className="font-medium text-sky-200 hover:underline">
              Open Stack Exchange →
            </Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <p className={cn("text-[11px] leading-relaxed text-zinc-500", className)}>
      {copy}{" "}
      <Link href={href} className="text-sky-300/90 hover:underline">
        Stack Exchange
      </Link>
    </p>
  );
}

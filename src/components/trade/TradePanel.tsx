"use client";

import { useState } from "react";
import { ArrowDownUp, Wallet } from "lucide-react";
import { DepositPanel } from "@/components/trade/DepositPanel";
import { SwapPanel } from "@/components/trade/SwapPanel";
import type { TrustReport } from "@/lib/launch/trust";
import type { TokenDetail } from "@/lib/types";
import { cn } from "@/lib/utils";

interface TradePanelProps {
  token: TokenDetail;
  trust?: TrustReport;
  initialSide?: "buy" | "sell";
}

type TradeTab = "swap" | "deposit";

export function TradePanel({ token, trust, initialSide = "buy" }: TradePanelProps) {
  const [tab, setTab] = useState<TradeTab>("swap");

  return (
    <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-zinc-100">Trade</h3>
        <ArrowDownUp className="h-4 w-4 text-zinc-500" />
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2 rounded-lg border border-purple-900/30 p-1">
        {(
          [
            { id: "swap" as const, label: "Swap", icon: ArrowDownUp },
            { id: "deposit" as const, label: "Deposit", icon: Wallet },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-sm font-medium transition",
              tab === id
                ? "bg-violet-500/15 text-violet-300"
                : "text-zinc-500 hover:text-zinc-300",
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === "swap" ? (
        <SwapPanel token={token} trust={trust} initialSide={initialSide} embedded />
      ) : (
        <DepositPanel />
      )}
    </div>
  );
}

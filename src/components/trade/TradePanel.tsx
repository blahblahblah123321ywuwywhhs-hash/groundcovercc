"use client";

import { useState } from "react";
import { ArrowDownUp, Gift, Wallet } from "lucide-react";
import { DepositPanel } from "@/components/trade/DepositPanel";
import { SendPanel } from "@/components/send/SendPanel";
import { SwapPanel } from "@/components/trade/SwapPanel";
import { useExperience } from "@/lib/experience/useExperience";
import type { TrustReport } from "@/lib/launch/trust";
import type { RegisteredLaunch } from "@/lib/launch/types";
import type { TokenDetail } from "@/lib/types";
import { cn } from "@/lib/utils";

interface TradePanelProps {
  token: TokenDetail;
  launch?: RegisteredLaunch | null;
  trust?: TrustReport;
  initialSide?: "buy" | "sell";
  initialTab?: TradeTab;
  swapDisabled?: boolean;
  buyDisabled?: boolean;
  disabledMessage?: string;
  /** Inside trade terminal — skip outer card chrome */
  terminalEmbedded?: boolean;
  marketMode?: import("@/lib/experience/market-modes").MarketMode;
}

type TradeTab = "swap" | "deposit" | "send";

export function TradePanel({
  token,
  launch,
  trust,
  initialSide = "buy",
  initialTab = "swap",
  swapDisabled = false,
  buyDisabled = false,
  disabledMessage,
  terminalEmbedded = false,
  marketMode = "hoard",
}: TradePanelProps) {
  const [tab, setTab] = useState<TradeTab>(initialTab);
  const { isFanSimple } = useExperience();

  return (
    <div className={terminalEmbedded ? "" : "rounded-xl border border-zinc-800/40 bg-[#181818] p-4"}>
      {!terminalEmbedded && (
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-zinc-100">
              {isFanSimple ? "Support this artist" : "Trade"}
            </h3>
            <p className="text-[10px] text-zinc-600">
              {isFanSimple
                ? "Stack coins — small support amounts only"
                : "Wallet, slippage, and pro controls"}
            </p>
          </div>
          <ArrowDownUp className="h-4 w-4 text-zinc-500" />
        </div>
      )}

      <div className="mb-4 grid grid-cols-3 gap-2 rounded-lg border border-zinc-800/50 p-1">
        {(
          [
            { id: "swap" as const, label: isFanSimple ? "Stack" : "Swap", icon: ArrowDownUp },
            { id: "send" as const, label: "Send", icon: Gift },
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
                ? "bg-zinc-800/60 text-zinc-300"
                : "text-zinc-500 hover:text-zinc-300",
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === "swap" ? (
        <SwapPanel
          token={token}
          launch={launch}
          trust={trust}
          initialSide={initialSide}
          embedded
          swapDisabled={swapDisabled}
          buyDisabled={buyDisabled}
          disabledMessage={disabledMessage}
          marketMode={marketMode}
        />
      ) : tab === "send" ? (
        <SendPanel token={token} embedded />
      ) : (
        <DepositPanel />
      )}
    </div>
  );
}

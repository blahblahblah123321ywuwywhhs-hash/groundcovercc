"use client";

import { CompanionSwapPanel } from "@/components/trade/CompanionSwapPanel";
import { TradePanel } from "@/components/trade/TradePanel";
import { useIsNativeApp } from "@/lib/native/platform";
import type { TrustReport } from "@/lib/launch/trust";
import type { TokenDetail } from "@/lib/types";

interface NativeTradePanelProps {
  token: TokenDetail;
  trust?: TrustReport;
  initialSide?: "buy" | "sell";
  initialTab?: "swap" | "deposit" | "send";
}

export function NativeTradePanel({
  token,
  trust,
  initialSide = "buy",
  initialTab = "swap",
}: NativeTradePanelProps) {
  const native = useIsNativeApp();

  if (native) {
    return <CompanionSwapPanel token={token} trust={trust} />;
  }

  return (
    <TradePanel
      token={token}
      trust={trust}
      initialSide={initialSide}
      initialTab={initialTab}
    />
  );
}

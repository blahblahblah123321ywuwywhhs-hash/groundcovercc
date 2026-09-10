"use client";

import { CompanionSwapPanel } from "@/components/trade/CompanionSwapPanel";
import { TradePanel } from "@/components/trade/TradePanel";
import { useIsNativeApp } from "@/lib/native/platform";
import type { TrustReport } from "@/lib/launch/trust";
import type { RegisteredLaunch } from "@/lib/launch/types";
import type { TokenDetail } from "@/lib/types";

interface NativeTradePanelProps {
  token: TokenDetail;
  launch?: RegisteredLaunch | null;
  trust?: TrustReport;
  initialSide?: "buy" | "sell";
  initialTab?: "swap" | "deposit" | "send";
  swapDisabled?: boolean;
  buyDisabled?: boolean;
  disabledMessage?: string;
  terminalEmbedded?: boolean;
  marketMode?: import("@/lib/experience/market-modes").MarketMode;
}

export function NativeTradePanel({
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
}: NativeTradePanelProps) {
  const native = useIsNativeApp();

  if (native) {
    return <CompanionSwapPanel token={token} trust={trust} />;
  }

  return (
    <TradePanel
      token={token}
      launch={launch}
      trust={trust}
      initialSide={initialSide}
      initialTab={initialTab}
      swapDisabled={swapDisabled}
      buyDisabled={buyDisabled}
      disabledMessage={disabledMessage}
      terminalEmbedded={terminalEmbedded}
      marketMode={marketMode}
    />
  );
}

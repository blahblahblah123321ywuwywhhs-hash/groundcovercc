export const FAN_SAFE_HEADER = "x-groundcover-fan-safe";
export const MARKET_MODE_HEADER = "x-groundcover-market-mode";
export const FAN_SLIPPAGE_HEADER = "x-groundcover-slippage-bps";

export function fanSafeFetchHeaders(
  marketMode: "hoard" | "chart",
  slippageBps?: number,
): Record<string, string> {
  const headers: Record<string, string> = {
    [FAN_SAFE_HEADER]: "1",
    [MARKET_MODE_HEADER]: marketMode,
  };
  if (slippageBps != null) {
    headers[FAN_SLIPPAGE_HEADER] = String(slippageBps);
  }
  return headers;
}

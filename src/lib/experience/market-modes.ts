/** Hoard market (fan default) vs chart market (degen + unlocked fans). */

export type MarketMode = "hoard" | "chart";

export const MARKET_MODE_KEY = "groundcover-market-mode-v1";
export const FAN_CHART_UNLOCK_KEY = "groundcover-fan-chart-unlock-v1";
export const FAN_PRACTICE_TRADE_KEY = "groundcover-fan-practice-trade-v1";

export function loadMarketMode(options?: { preferChart?: boolean }): MarketMode {
  if (typeof window === "undefined") {
    return options?.preferChart ? "chart" : "hoard";
  }
  const stored = window.localStorage.getItem(MARKET_MODE_KEY);
  if (stored === "chart" || stored === "hoard") return stored;
  return options?.preferChart ? "chart" : "hoard";
}

export function saveMarketMode(mode: MarketMode): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(MARKET_MODE_KEY, mode);
}

export function isChartMarketUnlocked(): boolean {
  if (typeof window === "undefined") return false;
  if (window.localStorage.getItem(FAN_CHART_UNLOCK_KEY) === "1") return true;
  if (window.localStorage.getItem("groundcover-fan-real-buy-v1") === "1") return true;
  if (window.localStorage.getItem(FAN_PRACTICE_TRADE_KEY) === "1") return true;
  return false;
}

export function unlockChartMarket(): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(FAN_CHART_UNLOCK_KEY, "1");
}

export function markPracticeTradeCompleted(): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(FAN_PRACTICE_TRADE_KEY, "1");
}

export const MARKET_MODE_COPY = {
  hoard: {
    title: "Stack market",
    subtitle: "Buy & hold small stacks — verified artist coins only",
    detail:
      "Small stacks, no chart panic. Degens trade on the chart market; fans stack here.",
  },
  chart: {
    title: "Chart market",
    subtitle: "Live prices — fast moves, tighter rules still apply for fans",
    detail:
      "Prices move quickly. Only trade what you can afford to lose. Stack market is safer for first buys.",
  },
} as const;

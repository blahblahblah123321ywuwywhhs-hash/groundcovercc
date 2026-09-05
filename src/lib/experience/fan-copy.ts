/** Fan-friendly copy — avoid trader panic language. */

export const FAN_REAL_BUY_KEY = "groundcover-fan-real-buy-v1";

export const FAN_STARTER_SOL_AMOUNTS = ["0.05", "0.1", "0.25"] as const;

export const PRO_TRADE_SOL_AMOUNTS = ["0.1", "0.25", "0.5", "1"] as const;

export const RED_DAY_THRESHOLD_PCT = -10;

export const COOLING_OFF_THRESHOLD_PCT = -5;

export function hasCompletedRealBuy(): boolean {
  if (typeof window === "undefined") return true;
  return window.localStorage.getItem(FAN_REAL_BUY_KEY) === "1";
}

export function markRealBuyCompleted(): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(FAN_REAL_BUY_KEY, "1");
}

export function isRedDay(priceChange24h: number): boolean {
  return priceChange24h <= RED_DAY_THRESHOLD_PCT;
}

export function isCoolingOff(priceChange24h: number): boolean {
  return priceChange24h <= COOLING_OFF_THRESHOLD_PCT;
}

/** Softer label for 24h move on fan surfaces. */
export function fanChangeLabel(priceChange24h: number): string {
  if (priceChange24h >= 5) return "Heating up today";
  if (priceChange24h <= RED_DAY_THRESHOLD_PCT) return "Cooling off today";
  if (priceChange24h < 0) return "Chill day";
  return "Steady today";
}

export function fanChangeDetail(priceChange24h: number): string {
  if (priceChange24h <= RED_DAY_THRESHOLD_PCT) {
    return "Red days are normal for artist coins — like hype settling after a drop. You're still supporting the artist.";
  }
  if (priceChange24h < 0) {
    return "Small dips happen every day. Only stack what you'd spend supporting the artist.";
  }
  return "Prices move all day — that's memecoins, not a savings account.";
}

export function fanBuyButtonLabel(symbol: string): string {
  return `Support · stack ${symbol}`;
}

export function fanSellButtonLabel(symbol: string): string {
  return `Cash out ${symbol}`;
}

export function fanSideLabel(side: "buy" | "sell"): string {
  return side === "buy" ? "Support" : "Cash out";
}

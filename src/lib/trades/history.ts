const STORAGE_KEY = "groundcover-trade-history";

export interface TradeHistoryEntry {
  id: string;
  mint: string;
  symbol: string;
  name: string;
  poolAddress: string;
  side: "buy" | "sell" | "send";
  amountIn: number;
  amountOut: number;
  unitIn: string;
  unitOut: string;
  priceUsd: number;
  recipient?: string;
  pnlUsd?: number;
  pnlPct?: number;
  practice: boolean;
  timestamp: number;
}

export const TRADE_HISTORY_EVENT = "groundcover:trade-history";

export function loadTradeHistory(): TradeHistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as TradeHistoryEntry[];
  } catch {
    return [];
  }
}

function saveTradeHistory(entries: TradeHistoryEntry[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, 200)));
  window.dispatchEvent(new CustomEvent(TRADE_HISTORY_EVENT));
}

function averageBuyPrice(entries: TradeHistoryEntry[], mint: string): number | null {
  const buys = entries.filter((entry) => entry.mint === mint && entry.side === "buy");
  if (buys.length === 0) return null;
  const totalSpent = buys.reduce((sum, entry) => sum + entry.amountIn, 0);
  const totalTokens = buys.reduce((sum, entry) => sum + entry.amountOut, 0);
  if (totalTokens <= 0) return null;
  return totalSpent / totalTokens;
}

export function recordTrade(input: {
  mint: string;
  symbol: string;
  name: string;
  poolAddress: string;
  side: "buy" | "sell";
  amountIn: number;
  amountOut: number;
  unitIn: string;
  unitOut: string;
  priceUsd: number;
  practice?: boolean;
}): TradeHistoryEntry {
  const history = loadTradeHistory();
  const entry: TradeHistoryEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    mint: input.mint,
    symbol: input.symbol,
    name: input.name,
    poolAddress: input.poolAddress,
    side: input.side,
    amountIn: input.amountIn,
    amountOut: input.amountOut,
    unitIn: input.unitIn,
    unitOut: input.unitOut,
    priceUsd: input.priceUsd,
    practice: Boolean(input.practice),
    timestamp: Date.now(),
  };

  if (input.side === "sell") {
    const avgBuySolPerToken = averageBuyPrice(history, input.mint);
    if (avgBuySolPerToken != null && input.amountIn > 0) {
      const costBasis = avgBuySolPerToken * input.amountIn;
      const proceeds = input.amountOut;
      entry.pnlUsd = proceeds - costBasis;
      entry.pnlPct = costBasis > 0 ? ((proceeds - costBasis) / costBasis) * 100 : 0;
    }
  }

  saveTradeHistory([entry, ...history]);
  return entry;
}

export function recordSend(input: {
  mint: string;
  symbol: string;
  name: string;
  poolAddress: string;
  amount: number;
  recipient: string;
  priceUsd: number;
}): TradeHistoryEntry {
  const entry: TradeHistoryEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    mint: input.mint,
    symbol: input.symbol,
    name: input.name,
    poolAddress: input.poolAddress,
    side: "send",
    amountIn: input.amount,
    amountOut: input.amount,
    unitIn: input.symbol,
    unitOut: input.symbol,
    priceUsd: input.priceUsd,
    recipient: input.recipient,
    practice: false,
    timestamp: Date.now(),
  };

  saveTradeHistory([entry, ...loadTradeHistory()]);
  return entry;
}

export function getHistorySummary(entries: TradeHistoryEntry[]) {
  const closed = entries.filter((entry) => entry.side === "sell" && entry.pnlUsd != null);
  const wins = closed.filter((entry) => (entry.pnlUsd ?? 0) > 0);
  const losses = closed.filter((entry) => (entry.pnlUsd ?? 0) < 0);
  const totalPnl = closed.reduce((sum, entry) => sum + (entry.pnlUsd ?? 0), 0);
  return { wins: wins.length, losses: losses.length, totalPnl, closed: closed.length };
}

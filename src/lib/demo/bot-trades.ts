import type { DemoTrade } from "@/lib/demo/trades";

const BOT_WALLETS = [
  "Demo Whale",
  "Launch Sniper",
  "Fan Stack",
  "Block Bundler",
  "Side Whale",
  "Diamond Fan",
  "Chart Ape",
  "Volume Bot",
  "KOL Fan",
  "Sniper 7",
  "Bundled Fan",
  "Micro Buyer",
];

export interface DemoBotPulse {
  side: "buy" | "sell";
  solAmount: number;
  trades: DemoTrade[];
}

function pickWallet(): string {
  return BOT_WALLETS[Math.floor(Math.random() * BOT_WALLETS.length)] ?? "Fan Bot";
}

function rollSolAmount(): number {
  if (Math.random() > 0.94) return 12 + Math.random() * 38;
  if (Math.random() > 0.75) return 2.5 + Math.random() * 7.5;
  return 0.08 + Math.random() * 2.2;
}

function buildTrade(
  side: "buy" | "sell",
  solAmount: number,
  priceUsd: number,
  id: string,
): DemoTrade {
  const amountUsd = solAmount * 150;
  return {
    id,
    side,
    amountUsd,
    amountTokens: amountUsd / Math.max(priceUsd, 0.000001),
    walletLabel: pickWallet(),
    timestamp: Date.now(),
  };
}

/** One rapid market pulse — usually 1–3 fake buys/sells. */
export function rollDemoBotPulse(priceUsd: number, sequence: number): DemoBotPulse {
  const burst = Math.random() > 0.55 ? 1 : Math.random() > 0.5 ? 2 : 3;
  const trades: DemoTrade[] = [];
  let side: "buy" | "sell" = "buy";
  let solAmount = 0;

  for (let index = 0; index < burst; index += 1) {
    const roll = Math.random();
    const tradeSide: "buy" | "sell" = roll > 0.18 ? "buy" : "sell";
    const tradeSol = rollSolAmount();
    trades.push(
      buildTrade(tradeSide, tradeSol, priceUsd, `bot-${sequence}-${index}-${Date.now()}`),
    );
    side = tradeSide;
    solAmount += tradeSide === "buy" ? tradeSol : -tradeSol;
  }

  const netSide: "buy" | "sell" = solAmount >= 0 ? "buy" : "sell";
  return {
    side: netSide,
    solAmount: Math.abs(solAmount),
    trades,
  };
}

export const DEMO_BOT_TICK_MS = 260;

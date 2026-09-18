import type { AudiencePersonaId } from "@/lib/audience/personas";
import { personaFromWalletLabel } from "@/lib/audience/personas";

export interface DemoTrade {
  id: string;
  side: "buy" | "sell";
  amountUsd: number;
  amountTokens: number;
  walletLabel: string;
  timestamp: number;
  /** Simulated trader type — maps to audience personas doc. */
  personaId?: AudiencePersonaId;
}

const WALLETS = [
  "Demo Whale",
  "Launch Sniper",
  "Fan Stack",
  "Block Bundler",
  "Side Whale",
  "Diamond Fan",
];

function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16_807 + 0) % 2_147_483_647;
    return (state % 1000) / 1000;
  };
}

export function generateDemoTrades(count = 20, priceUsd = 0.0042): DemoTrade[] {
  const rand = seededRandom(Math.floor(Date.now() / 60_000));
  const trades: DemoTrade[] = [];
  const now = Date.now();

  for (let index = 0; index < count; index += 1) {
    const side: "buy" | "sell" = rand() > 0.42 ? "buy" : "sell";
    const amountUsd = 40 + rand() * 4200;
    const amountTokens = amountUsd / priceUsd;

    const walletLabel = WALLETS[Math.floor(rand() * WALLETS.length)] ?? "Trader";
    trades.push({
      id: `demo-trade-${index}`,
      side,
      amountUsd,
      amountTokens,
      walletLabel,
      personaId: personaFromWalletLabel(walletLabel),
      timestamp: now - index * (30_000 + rand() * 120_000),
    });
  }

  return trades;
}

import { personaFromBotProfile } from "@/lib/audience/personas";
import type { ChartTimeframe } from "@/lib/demo/types";
import type { DemoTrade } from "@/lib/demo/trades";

export const DEMO_BOT_TICK_MS = 420;

type BotProfile = "fan" | "sniper" | "insider" | "whale";

const PROFILE_WALLETS: Record<BotProfile, string[]> = {
  fan: ["Fan Stack", "Diamond Fan", "KOL Fan", "Bundled Fan", "Micro Buyer", "Chart Ape"],
  sniper: ["Launch Sniper", "Sniper 7", "Block Bundler"],
  insider: ["Side Whale", "Demo Whale", "Volume Bot"],
  whale: ["Demo Whale", "Side Whale"],
};

export interface DemoBotSimContext {
  timeframe: ChartTimeframe;
  /** Ms since demo session started (resets on timeframe reload). */
  elapsedMs: number;
  /** Target price — sim mean-reverts here so short timeframes don't moon forever. */
  anchorPriceUsd: number;
}

export interface DemoBotPulse {
  side: "buy" | "sell";
  solAmount: number;
  trades: DemoTrade[];
}

type LaunchPhase = "snipe" | "fan_wave" | "distribution";

function getLaunchPhase(elapsedMs: number): LaunchPhase {
  if (elapsedMs < 90_000) return "snipe";
  if (elapsedMs < 480_000) return "fan_wave";
  return "distribution";
}

function pickProfile(phase: LaunchPhase): BotProfile {
  const roll = Math.random();
  if (phase === "snipe") {
    if (roll > 0.55) return "sniper";
    if (roll > 0.25) return "whale";
    return "fan";
  }
  if (phase === "fan_wave") {
    if (roll > 0.78) return "fan";
    if (roll > 0.12) return "insider";
    return roll > 0.06 ? "whale" : "sniper";
  }
  if (roll > 0.52) return "insider";
  if (roll > 0.22) return "fan";
  return "whale";
}

function pickWallet(profile: BotProfile): string {
  const pool = PROFILE_WALLETS[profile];
  return pool[Math.floor(Math.random() * pool.length)] ?? "Fan Bot";
}

function rollSolForProfile(profile: BotProfile, phase: LaunchPhase): number {
  if (profile === "whale") {
    return phase === "snipe" ? 4 + Math.random() * 12 : 2.5 + Math.random() * 8;
  }
  if (profile === "sniper") {
    return phase === "snipe" ? 1.5 + Math.random() * 5 : 0.4 + Math.random() * 2.2;
  }
  if (profile === "insider") {
    return phase === "distribution" ? 1.2 + Math.random() * 6 : 0.35 + Math.random() * 2.5;
  }
  return 0.04 + Math.random() * 0.95;
}

/** Buy probability with mean reversion + launch-day script. */
export function demoBotBuyProbability(priceUsd: number, ctx: DemoBotSimContext): number {
  const anchor = Math.max(ctx.anchorPriceUsd, 0.000001);
  const ratio = priceUsd / anchor;
  let buyP = 0.5;

  if (ratio > 1.04) buyP -= Math.min(0.32, (ratio - 1) * 1.4);
  if (ratio < 0.96) buyP += Math.min(0.32, (1 - ratio) * 1.4);

  const phase = getLaunchPhase(ctx.elapsedMs);
  if (phase === "snipe") buyP += 0.07;
  if (phase === "distribution") buyP -= 0.08;

  return Math.max(0.12, Math.min(0.88, buyP));
}

function rollTradeSide(priceUsd: number, ctx: DemoBotSimContext): "buy" | "sell" {
  return Math.random() < demoBotBuyProbability(priceUsd, ctx) ? "buy" : "sell";
}

function buildTrade(
  side: "buy" | "sell",
  solAmount: number,
  priceUsd: number,
  walletLabel: string,
  id: string,
  personaId: DemoTrade["personaId"],
): DemoTrade {
  const amountUsd = solAmount * 150;
  return {
    id,
    side,
    amountUsd,
    amountTokens: amountUsd / Math.max(priceUsd, 0.000001),
    walletLabel,
    personaId,
    timestamp: Date.now(),
  };
}

/** One rapid market pulse — usually 1–2 simulated trades (fan / sniper / insider sizes). */
export function rollDemoBotPulse(
  priceUsd: number,
  sequence: number,
  ctx: DemoBotSimContext,
): DemoBotPulse {
  const phase = getLaunchPhase(ctx.elapsedMs);
  const burst = Math.random() > 0.38 ? 1 : 2;
  const trades: DemoTrade[] = [];
  let netSol = 0;
  let runningPrice = priceUsd;

  for (let index = 0; index < burst; index += 1) {
    const profile = pickProfile(phase);
    const tradeSide = rollTradeSide(runningPrice, ctx);
    const tradeSol = rollSolForProfile(profile, phase);
    const walletLabel = pickWallet(profile);

    trades.push(
      buildTrade(
        tradeSide,
        tradeSol,
        runningPrice,
        walletLabel,
        `bot-${sequence}-${index}-${Date.now()}`,
        personaFromBotProfile(profile, phase),
      ),
    );

    netSol += tradeSide === "buy" ? tradeSol : -tradeSol;
    const impactHint = tradeSol * 0.00035 * (tradeSide === "buy" ? 1 : -1);
    runningPrice = Math.max(runningPrice * (1 + impactHint), 0.000001);
  }

  const netSide: "buy" | "sell" = netSol >= 0 ? "buy" : "sell";
  return {
    side: netSide,
    solAmount: Math.abs(netSol),
    trades,
  };
}

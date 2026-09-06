import { DEMO_MINT, DEMO_POOL, DEMO_TOKEN } from "./demo-coin";
import type { TopHolderEntry } from "./types";

export type HolderCategory = "whale" | "sniper" | "bundler" | "dev" | "lp" | "fan";

export interface DemoHolder extends TopHolderEntry {
  category: HolderCategory;
}

export const HOLDER_CATEGORY_LABELS: Record<HolderCategory, string> = {
  whale: "Whale",
  sniper: "Sniper",
  bundler: "Bundler",
  dev: "Dev",
  lp: "LP",
  fan: "Fan",
};

export const HOLDER_CATEGORY_COLORS: Record<HolderCategory, string> = {
  whale: "#86efac",
  sniper: "#fb7185",
  bundler: "#fbbf24",
  dev: "#f472b6",
  lp: "#34d399",
  fan: "#67e8f9",
};

export const DEMO_HOLDERS: DemoHolder[] = [
  {
    rank: 1,
    address: "HoArD1111111111111111111111111111111111111",
    displayName: "Demo Whale",
    symbol: "DEMO",
    tokenName: DEMO_TOKEN.name,
    mint: DEMO_MINT,
    poolAddress: DEMO_POOL,
    balanceTokens: 142_000_000,
    valueUsd: 596_400,
    percentOfSupply: 14.2,
    category: "whale",
  },
  {
    rank: 2,
    address: "Snip2222222222222222222222222222222222222",
    displayName: "Launch Sniper",
    symbol: "DEMO",
    tokenName: DEMO_TOKEN.name,
    mint: DEMO_MINT,
    poolAddress: DEMO_POOL,
    balanceTokens: 48_000_000,
    valueUsd: 201_600,
    percentOfSupply: 4.8,
    category: "sniper",
  },
  {
    rank: 3,
    address: "Bund3333333333333333333333333333333333333",
    displayName: "Block Bundler",
    symbol: "DEMO",
    tokenName: DEMO_TOKEN.name,
    mint: DEMO_MINT,
    poolAddress: DEMO_POOL,
    balanceTokens: 36_000_000,
    valueUsd: 151_200,
    percentOfSupply: 3.6,
    category: "bundler",
  },
  {
    rank: 4,
    address: "Dev444444444444444444444444444444444444444",
    displayName: "Rap Dev",
    symbol: "DEMO",
    tokenName: DEMO_TOKEN.name,
    mint: DEMO_MINT,
    poolAddress: DEMO_POOL,
    balanceTokens: 100_000_000,
    valueUsd: 420_000,
    percentOfSupply: 10,
    category: "dev",
  },
  {
    rank: 5,
    address: "LP5555555555555555555555555555555555555555",
    displayName: "LP Vault",
    symbol: "DEMO",
    tokenName: DEMO_TOKEN.name,
    mint: DEMO_MINT,
    poolAddress: DEMO_POOL,
    balanceTokens: 220_000_000,
    valueUsd: 924_000,
    percentOfSupply: 22,
    category: "lp",
  },
  {
    rank: 6,
    address: "Fan666666666666666666666666666666666666666",
    displayName: "Fan Stack",
    symbol: "DEMO",
    tokenName: DEMO_TOKEN.name,
    mint: DEMO_MINT,
    poolAddress: DEMO_POOL,
    balanceTokens: 52_000_000,
    valueUsd: 218_400,
    percentOfSupply: 5.2,
    category: "fan",
  },
  {
    rank: 7,
    address: "Whale7777777777777777777777777777777777777",
    displayName: "Side Whale",
    symbol: "DEMO",
    tokenName: DEMO_TOKEN.name,
    mint: DEMO_MINT,
    poolAddress: DEMO_POOL,
    balanceTokens: 31_000_000,
    valueUsd: 130_200,
    percentOfSupply: 3.1,
    category: "whale",
  },
  {
    rank: 8,
    address: "Snip888888888888888888888888888888888888888",
    displayName: "Fast Sniper",
    symbol: "DEMO",
    tokenName: DEMO_TOKEN.name,
    mint: DEMO_MINT,
    poolAddress: DEMO_POOL,
    balanceTokens: 18_000_000,
    valueUsd: 75_600,
    percentOfSupply: 1.8,
    category: "sniper",
  },
  {
    rank: 9,
    address: "Fan9999999999999999999999999999999999999999",
    displayName: "Diamond Fan",
    symbol: "DEMO",
    tokenName: DEMO_TOKEN.name,
    mint: DEMO_MINT,
    poolAddress: DEMO_POOL,
    balanceTokens: 24_000_000,
    valueUsd: 100_800,
    percentOfSupply: 2.4,
    category: "fan",
  },
  {
    rank: 10,
    address: "Bund000000000000000000000000000000000000000",
    displayName: "Mini Bundler",
    symbol: "DEMO",
    tokenName: DEMO_TOKEN.name,
    mint: DEMO_MINT,
    poolAddress: DEMO_POOL,
    balanceTokens: 12_000_000,
    valueUsd: 50_400,
    percentOfSupply: 1.2,
    category: "bundler",
  },
];

export function getDemoHolders(): DemoHolder[] {
  return DEMO_HOLDERS;
}

export function getHolderStats(holders: DemoHolder[]) {
  const top10 = holders.slice(0, 10).reduce((sum, h) => sum + h.percentOfSupply, 0);
  const sniperPct = holders
    .filter((h) => h.category === "sniper" || h.category === "bundler")
    .reduce((sum, h) => sum + h.percentOfSupply, 0);
  const devPct = holders.filter((h) => h.category === "dev").reduce((sum, h) => sum + h.percentOfSupply, 0);
  const lpPct = holders.filter((h) => h.category === "lp").reduce((sum, h) => sum + h.percentOfSupply, 0);

  return {
    holderCount: 1842,
    top10Pct: top10,
    sniperPct,
    devPct,
    lpPct,
  };
}

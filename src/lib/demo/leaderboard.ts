import { DEMO_MINT, DEMO_POOL, DEMO_TOKEN } from "@/lib/demo/demo-coin";
import { getDemoHolders } from "@/lib/demo/holders";
import type { HoardedCoinEntry, TopHolderEntry } from "@/lib/demo/types";
import { fetchVerifiedTokenFeed } from "@/lib/token/analytics";

const DEMO_HOARDED: HoardedCoinEntry[] = [
  {
    rank: 1,
    symbol: "DEMO",
    name: "GroundCover Demo",
    mint: DEMO_MINT,
    poolAddress: DEMO_POOL,
    topHolderPct: 14.2,
    topHolderAddress: "HoArD1111111111111111111111111111111111111",
    hoardScore: 92,
    marketCapUsd: DEMO_TOKEN.marketCapUsd,
  },
  {
    rank: 2,
    symbol: "VAULT",
    name: "Vault Kings",
    mint: "VAUL11111111111111111111111111111111111111",
    poolAddress: "VAULPOOL111111111111111111111111111111111",
    topHolderPct: 11.8,
    topHolderAddress: "Whale2222222222222222222222222222222222222",
    hoardScore: 84,
    marketCapUsd: 2_100_000,
  },
  {
    rank: 3,
    symbol: "RAP",
    name: "Rap Sheet",
    mint: "RAP111111111111111111111111111111111111111",
    poolAddress: "RAPPOOL11111111111111111111111111111111111",
    topHolderPct: 9.6,
    topHolderAddress: "Stack3333333333333333333333333333333333333",
    hoardScore: 76,
    marketCapUsd: 1_450_000,
  },
];

const DEMO_HOLDERS: TopHolderEntry[] = [
  {
    rank: 1,
    address: "HoArD1111111111111111111111111111111111111",
    displayName: "Demo Whale",
    symbol: "DEMO",
    tokenName: "GroundCover Demo",
    mint: DEMO_MINT,
    poolAddress: DEMO_POOL,
    balanceTokens: 142_000_000,
    valueUsd: 596_400,
    percentOfSupply: 14.2,
  },
  {
    rank: 2,
    address: "Whale2222222222222222222222222222222222222",
    displayName: "Vault King",
    symbol: "VAULT",
    tokenName: "Vault Kings",
    mint: "VAUL11111111111111111111111111111111111111",
    poolAddress: "VAULPOOL111111111111111111111111111111111",
    balanceTokens: 118_000_000,
    valueUsd: 247_800,
    percentOfSupply: 11.8,
  },
  {
    rank: 3,
    address: "Stack3333333333333333333333333333333333333",
    displayName: "Stack Lord",
    symbol: "RAP",
    tokenName: "Rap Sheet",
    mint: "RAP111111111111111111111111111111111111111",
    poolAddress: "RAPPOOL11111111111111111111111111111111111",
    balanceTokens: 96_000_000,
    valueUsd: 139_200,
    percentOfSupply: 9.6,
  },
  {
    rank: 4,
    address: "Fan444444444444444444444444444444444444444",
    displayName: "Fan Stack",
    symbol: "DEMO",
    tokenName: "GroundCover Demo",
    mint: DEMO_MINT,
    poolAddress: DEMO_POOL,
    balanceTokens: 52_000_000,
    valueUsd: 218_400,
    percentOfSupply: 5.2,
  },
];

export async function fetchHoardedLeaderboard(): Promise<HoardedCoinEntry[]> {
  try {
    const tokens = await fetchVerifiedTokenFeed();
    if (tokens.length === 0) return DEMO_HOARDED;

    return tokens.slice(0, 8).map((token, index) => ({
      rank: index + 1,
      symbol: token.symbol,
      name: token.name,
      mint: token.address,
      poolAddress: token.poolAddress,
      topHolderPct: Math.min(4 + index * 1.2, 15),
      topHolderAddress: `${token.address.slice(0, 4)}…${token.address.slice(-4)}`,
      hoardScore: Math.round(90 - index * 7 + Math.abs(token.priceChange24h)),
      marketCapUsd: token.marketCapUsd,
    }));
  } catch {
    return DEMO_HOARDED;
  }
}

export async function fetchTopHoldersLeaderboard(): Promise<TopHolderEntry[]> {
  try {
    const hoarded = await fetchHoardedLeaderboard();
    if (hoarded.length <= 1) return DEMO_HOLDERS;

    return hoarded.slice(0, 6).map((entry, index) => ({
      rank: index + 1,
      address: entry.topHolderAddress,
      displayName: `Top ${entry.symbol} holder`,
      symbol: entry.symbol,
      tokenName: entry.name,
      mint: entry.mint,
      poolAddress: entry.poolAddress,
      balanceTokens: Math.round((entry.topHolderPct / 100) * 1_000_000_000),
      valueUsd: Math.round(entry.marketCapUsd * (entry.topHolderPct / 100)),
      percentOfSupply: entry.topHolderPct,
    }));
  } catch {
    return DEMO_HOLDERS;
  }
}

export function getDemoHoldersForCoin(mint: string): TopHolderEntry[] {
  if (mint === DEMO_MINT) {
    return getDemoHolders();
  }
  return DEMO_HOLDERS.filter((entry) => entry.mint === mint).sort(
    (a, b) => b.valueUsd - a.valueUsd,
  );
}

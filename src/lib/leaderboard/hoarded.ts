import type { HoardedCoinEntry } from "@/lib/demo/types";
import { computeHoardScore, liquidityToMcPct } from "@/lib/leaderboard/hoard-score";
import {
  fetchTokenHolderBubbles,
  topHolderConcentration,
} from "@/lib/leaderboard/token-holders";
import { getLeaderboardTokens } from "@/lib/leaderboard/tokens";
import type { TokenDetail } from "@/lib/types";

const BATCH_SIZE = 3;

async function hoardEntryForToken(
  token: TokenDetail,
): Promise<Omit<HoardedCoinEntry, "rank"> | null> {
  const holders = await fetchTokenHolderBubbles(token.address);
  if (holders.length === 0) return null;

  const { topHolderPct, top10Pct, topHolderAddress } = topHolderConcentration(holders);
  const hoardScore = computeHoardScore({
    topHolderPct,
    top10Pct,
    liquidityToMcPct: liquidityToMcPct(token.liquidityUsd, token.marketCapUsd),
    holderCount: holders.length,
  });

  return {
    symbol: token.symbol,
    name: token.name,
    mint: token.address,
    poolAddress: token.poolAddress,
    topHolderPct,
    topHolderAddress,
    hoardScore,
    marketCapUsd: token.marketCapUsd,
  };
}

export async function fetchHoardedLeaderboard(limit = 20): Promise<HoardedCoinEntry[]> {
  const tokens = await getLeaderboardTokens();
  const scored: Omit<HoardedCoinEntry, "rank">[] = [];

  for (let index = 0; index < tokens.length; index += BATCH_SIZE) {
    const batch = tokens.slice(index, index + BATCH_SIZE);
    const entries = await Promise.all(batch.map((token) => hoardEntryForToken(token)));
    scored.push(...entries.filter((entry): entry is Omit<HoardedCoinEntry, "rank"> => entry !== null));
  }

  return scored
    .sort((a, b) => {
      if (b.hoardScore !== a.hoardScore) return b.hoardScore - a.hoardScore;
      return b.topHolderPct - a.topHolderPct;
    })
    .slice(0, limit)
    .map((entry, index) => ({
      ...entry,
      rank: index + 1,
    }));
}

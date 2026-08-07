import { DEMO_MINT, DEMO_POOL, DEMO_TOKEN } from "@/lib/demo/demo-coin";
import type { BigMoveEvent } from "@/lib/demo/types";
import { fetchVerifiedTokenFeed } from "@/lib/token/analytics";
import type { TokenRow } from "@/lib/types";

const DEMO_MOVES: BigMoveEvent[] = [
  {
    id: "demo-pump-1",
    symbol: "DEMO",
    name: "GroundCover Demo",
    mint: DEMO_MINT,
    poolAddress: DEMO_POOL,
    changePct: 47.2,
    windowLabel: "15m",
    priceUsd: 0.0042,
    volumeUsd: 128_000,
    headline: "DEMO ripping — +47% in 15 minutes on heavy buy flow",
    severity: "hot",
    timestamp: Date.now() - 8 * 60_000,
  },
  {
    id: "demo-whale",
    symbol: "DEMO",
    name: "GroundCover Demo",
    mint: DEMO_MINT,
    poolAddress: DEMO_POOL,
    changePct: 12.8,
    windowLabel: "5m",
    priceUsd: 0.0042,
    volumeUsd: 420_000,
    headline: "Whale alert: 120 SOL market buy on DEMO",
    severity: "hot",
    timestamp: Date.now() - 22 * 60_000,
  },
  {
    id: "demo-dip",
    symbol: "DEMO",
    name: "GroundCover Demo",
    mint: DEMO_MINT,
    poolAddress: DEMO_POOL,
    changePct: -18.6,
    windowLabel: "1h",
    priceUsd: 0.0042,
    volumeUsd: 64_000,
    headline: "Fast retrace — DEMO -18.6% after local top",
    severity: "warm",
    timestamp: Date.now() - 55 * 60_000,
  },
];

function tokenToMove(token: TokenRow, index: number): BigMoveEvent {
  const change = token.priceChange24h;
  const absChange = Math.abs(change);
  const severity: BigMoveEvent["severity"] =
    absChange >= 25 ? "hot" : absChange >= 10 ? "warm" : "cool";

  const direction = change >= 0 ? "up" : "down";
  const headline =
    absChange >= 20
      ? `${token.symbol} ${direction} ${absChange.toFixed(1)}% — major move on ${token.dex}`
      : `${token.symbol} moving ${direction} ${absChange.toFixed(1)}% with ${Math.round(token.volume24hUsd / 1000)}k volume`;

  return {
    id: `live-${token.address}-${index}`,
    symbol: token.symbol,
    name: token.name,
    mint: token.address,
    poolAddress: token.poolAddress,
    changePct: change,
    windowLabel: "24h",
    priceUsd: token.priceUsd,
    volumeUsd: token.volume24hUsd,
    headline,
    severity,
    timestamp: Date.now() - (index + 1) * 12 * 60_000,
  };
}

export async function fetchBigMoveFeed(limit = 30): Promise<BigMoveEvent[]> {
  let liveMoves: BigMoveEvent[] = [];

  try {
    const tokens = await fetchVerifiedTokenFeed();
    liveMoves = tokens
      .filter((token) => Math.abs(token.priceChange24h) >= 5)
      .sort((a, b) => Math.abs(b.priceChange24h) - Math.abs(a.priceChange24h))
      .slice(0, 12)
      .map(tokenToMove);
  } catch {
    liveMoves = [];
  }

  const combined = [...DEMO_MOVES, ...liveMoves].sort(
    (a, b) => b.timestamp - a.timestamp,
  );

  if (combined.length === 0) {
    return [
      {
        ...DEMO_MOVES[0],
        headline: `${DEMO_TOKEN.symbol} demo board active — connect launches to populate live moves`,
      },
    ];
  }

  return combined.slice(0, limit);
}

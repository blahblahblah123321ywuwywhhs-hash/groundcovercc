import { SOL_MINT } from "@/lib/constants";
import { DEMO_TOKEN } from "@/lib/demo/demo-coin";
import type { TokenRow } from "@/lib/types";

export const SOL_PRESET: TokenRow = {
  id: "sol",
  name: "Solana",
  symbol: "SOL",
  address: SOL_MINT,
  poolAddress: SOL_MINT,
  priceUsd: 0,
  priceChange24h: 0,
  marketCapUsd: 0,
  volume24hUsd: 0,
  liquidityUsd: 0,
  ageMinutes: 0,
  txns24h: 0,
  dex: "native",
};

export const PRESET_TOKENS: TokenRow[] = [
  SOL_PRESET,
  {
    id: DEMO_TOKEN.id,
    name: DEMO_TOKEN.name,
    symbol: DEMO_TOKEN.symbol,
    address: DEMO_TOKEN.address,
    poolAddress: DEMO_TOKEN.poolAddress,
    priceUsd: DEMO_TOKEN.priceUsd,
    priceChange24h: DEMO_TOKEN.priceChange24h,
    marketCapUsd: DEMO_TOKEN.marketCapUsd,
    volume24hUsd: DEMO_TOKEN.volume24hUsd,
    liquidityUsd: DEMO_TOKEN.liquidityUsd,
    ageMinutes: DEMO_TOKEN.ageMinutes,
    txns24h: DEMO_TOKEN.txns24h,
    dex: DEMO_TOKEN.dex,
  },
];

export type SearchTab = "verified" | "trending" | "new";
export type SearchSort = "mc" | "volume" | "change" | "age";

export function sortTokens(tokens: TokenRow[], sort: SearchSort): TokenRow[] {
  const copy = [...tokens];
  switch (sort) {
    case "volume":
      return copy.sort((a, b) => b.volume24hUsd - a.volume24hUsd);
    case "change":
      return copy.sort((a, b) => b.priceChange24h - a.priceChange24h);
    case "age":
      return copy.sort((a, b) => a.ageMinutes - b.ageMinutes);
    default:
      return copy.sort((a, b) => b.marketCapUsd - a.marketCapUsd);
  }
}

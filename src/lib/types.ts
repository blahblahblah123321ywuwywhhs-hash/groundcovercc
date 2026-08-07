export type FeedTab = "trending" | "new" | "gainers";

export interface TokenRow {
  id: string;
  name: string;
  symbol: string;
  address: string;
  poolAddress: string;
  imageUrl?: string;
  priceUsd: number;
  priceChange24h: number;
  marketCapUsd: number;
  volume24hUsd: number;
  liquidityUsd: number;
  ageMinutes: number;
  txns24h: number;
  dex: string;
}

export interface TokenDetail extends TokenRow {
  fdvUsd: number;
  pairCreatedAt?: number;
  website?: string;
  twitter?: string;
  telegram?: string;
}

export interface OhlcvCandle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface SwapQuote {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  priceImpactPct: number;
  routePlan: unknown[];
  platformFee?: { amount?: string; feeBps?: number } | null;
}

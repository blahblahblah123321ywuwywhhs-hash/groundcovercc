export type ChartTimeframe = "1s" | "1m" | "5m" | "15m" | "1h" | "4h" | "1D";
export type ChartStyle = "candlestick" | "line";

export interface ChartTheme {
  upColor: string;
  downColor: string;
  wickUpColor: string;
  wickDownColor: string;
  lineColor: string;
}

export interface BigMoveEvent {
  id: string;
  symbol: string;
  name: string;
  mint: string;
  poolAddress: string;
  changePct: number;
  windowLabel: string;
  priceUsd: number;
  volumeUsd: number;
  headline: string;
  severity: "hot" | "warm" | "cool";
  timestamp: number;
}

export type LeaderboardMode = "kol" | "hoarded" | "holders";

export interface KolLeaderboardEntry {
  rank: number;
  id: string;
  handle: string;
  displayName: string;
  wins: number;
  losses: number;
  winRate: number;
  totalPnlUsd: number;
  volumeUsd: number;
  bestTradeUsd: number;
  streak: number;
}

export interface HoardedCoinEntry {
  rank: number;
  symbol: string;
  name: string;
  mint: string;
  poolAddress: string;
  topHolderPct: number;
  topHolderAddress: string;
  hoardScore: number;
  marketCapUsd: number;
}

export interface TopHolderEntry {
  rank: number;
  address: string;
  displayName: string;
  symbol: string;
  tokenName: string;
  mint: string;
  poolAddress: string;
  balanceTokens: number;
  valueUsd: number;
  percentOfSupply: number;
}

export interface PremiereLaunch {
  id: string;
  symbol: string;
  name: string;
  imageUrl?: string;
  premiereAt: number;
  artistName: string;
  artistUserId: string;
  artistEmail?: string;
  artistImage?: string | null;
  spotifyArtistName?: string | null;
  description: string;
  mint?: string;
  poolAddress?: string;
}

export interface RapDevProfile {
  userId: string;
  name: string;
  email: string;
  username: string | null;
  image: string | null;
  spotifyArtistName?: string | null;
  spotifyMonthlyListeners?: number | null;
  upcomingPremieres: number;
  followerCount: number;
}

export const DEFAULT_CHART_THEME: ChartTheme = {
  upColor: "#86efac",
  downColor: "#fb7185",
  wickUpColor: "#86efac",
  wickDownColor: "#fb7185",
  lineColor: "#d4d4d8",
};

export const CHART_THEMES: Record<string, ChartTheme> = {
  charcoal: DEFAULT_CHART_THEME,
  emerald: {
    upColor: "#34d399",
    downColor: "#f87171",
    wickUpColor: "#34d399",
    wickDownColor: "#f87171",
    lineColor: "#6ee7b7",
  },
  cyan: {
    upColor: "#22d3ee",
    downColor: "#fb7185",
    wickUpColor: "#22d3ee",
    wickDownColor: "#fb7185",
    lineColor: "#67e8f9",
  },
};

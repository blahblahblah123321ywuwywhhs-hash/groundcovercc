import { generateDemoOhlcv, DEMO_POOL, DEMO_TOKEN } from "@/lib/demo/demo-coin";
import { fetchOhlcv } from "@/lib/gecko";
import type { ChartTimeframe } from "@/lib/demo/types";
import type { OhlcvCandle } from "@/lib/types";

export const TV_SUPPORTED_RESOLUTIONS = ["5", "15", "60", "240", "1D"] as const;
export type TvResolution = (typeof TV_SUPPORTED_RESOLUTIONS)[number];

const RESOLUTION_TO_TIMEFRAME: Record<TvResolution, ChartTimeframe> = {
  "5": "5m",
  "15": "15m",
  "60": "1h",
  "240": "4h",
  "1D": "1D",
};

const RESOLUTION_TO_GECKO: Record<
  TvResolution,
  { unit: "minute" | "hour" | "day"; aggregate: number; limit: number }
> = {
  "5": { unit: "minute", aggregate: 5, limit: 300 },
  "15": { unit: "minute", aggregate: 15, limit: 240 },
  "60": { unit: "hour", aggregate: 1, limit: 240 },
  "240": { unit: "hour", aggregate: 4, limit: 180 },
  "1D": { unit: "day", aggregate: 1, limit: 365 },
};

export function parseTvSymbol(raw: string): { pool: string; isDemo: boolean } {
  const symbol = decodeURIComponent(raw.trim());
  if (symbol === DEMO_TOKEN.symbol || symbol.startsWith("DEMO") || symbol.includes("DEMO")) {
    return { pool: DEMO_POOL, isDemo: true };
  }
  if (symbol.includes(":")) {
    const [, address] = symbol.split(":");
    return { pool: address?.trim() || symbol, isDemo: false };
  }
  return { pool: symbol, isDemo: false };
}

export function resolutionToTimeframe(resolution: string): ChartTimeframe {
  return RESOLUTION_TO_TIMEFRAME[resolution as TvResolution] ?? "5m";
}

export async function fetchTvBars(
  symbol: string,
  resolution: string,
  from: number,
  to: number,
): Promise<OhlcvCandle[]> {
  const { pool, isDemo } = parseTvSymbol(symbol);
  const tvResolution = (TV_SUPPORTED_RESOLUTIONS.includes(resolution as TvResolution)
    ? resolution
    : "5") as TvResolution;

  let candles: OhlcvCandle[];
  if (isDemo) {
    candles = generateDemoOhlcv(resolutionToTimeframe(tvResolution), DEMO_TOKEN.priceUsd);
  } else {
    const gecko = RESOLUTION_TO_GECKO[tvResolution];
    candles = await fetchOhlcv(pool, gecko.unit, gecko.aggregate, gecko.limit);
  }

  return candles.filter((candle) => candle.time >= from && candle.time <= to).length > 0
    ? candles.filter((candle) => candle.time >= from && candle.time <= to)
    : candles;
}

export function candlesToUdfHistory(candles: OhlcvCandle[]) {
  if (candles.length === 0) {
    return { s: "no_data" as const };
  }

  return {
    s: "ok" as const,
    t: candles.map((c) => c.time),
    o: candles.map((c) => c.open),
    h: candles.map((c) => c.high),
    l: candles.map((c) => c.low),
    c: candles.map((c) => c.close),
    v: candles.map((c) => c.volume),
  };
}

export function buildSymbolInfo(symbol: string) {
  const { pool, isDemo } = parseTvSymbol(symbol);
  const name = isDemo ? DEMO_TOKEN.name : pool.slice(0, 6);
  const ticker = isDemo ? DEMO_TOKEN.symbol : pool.slice(0, 8);

  return {
    name: isDemo ? "GROUNDCOVER:DEMO" : `SOLANA:${pool}`,
    ticker,
    description: isDemo ? "GroundCover Demo" : "Solana pool",
    type: "crypto",
    session: "24x7",
    timezone: "Etc/UTC",
    exchange: isDemo ? "GROUNDCOVER" : "SOLANA",
    listed_exchange: isDemo ? "GROUNDCOVER" : "SOLANA",
    format: "price",
    pricescale: 100000000,
    minmov: 1,
    has_intraday: true,
    has_daily: true,
    has_weekly_and_monthly: false,
    supported_resolutions: [...TV_SUPPORTED_RESOLUTIONS],
    intraday_multipliers: ["5", "15", "60", "240"],
    volume_precision: 2,
    data_status: "streaming",
    currency_code: "USD",
    original_currency_code: "USD",
  };
}

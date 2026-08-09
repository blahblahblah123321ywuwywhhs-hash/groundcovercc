import { GECKO_BASE } from "./constants";
import { parseNumber } from "./format";
import type { FeedTab, OhlcvCandle, TokenDetail, TokenRow } from "./types";

interface GeckoPool {
  id: string;
  type: string;
  attributes: {
    name: string;
    address: string;
    base_token_price_usd: string;
    quote_token_price_usd: string;
    fdv_usd: string;
    market_cap_usd: string | null;
    price_change_percentage: {
      h24: string;
    };
    volume_usd: {
      h24: string;
    };
    reserve_in_usd: string;
    transactions: {
      h24: {
        buys: number;
        sells: number;
      };
    };
    pool_created_at: string;
  };
  relationships: {
    base_token: { data: { id: string } };
    quote_token: { data: { id: string } };
  };
}

interface GeckoIncludedToken {
  id: string;
  type: string;
  attributes: {
    address: string;
    name: string;
    symbol: string;
    image_url: string | null;
    websites?: string[];
    twitter_handle?: string;
    telegram_handle?: string;
  };
}

function tokenFromPool(
  pool: GeckoPool,
  tokens: Map<string, GeckoIncludedToken>,
): TokenRow | null {
  const baseTokenId = pool.relationships.base_token.data.id;
  const token = tokens.get(baseTokenId);
  if (!token) return null;

  const createdAt = new Date(pool.attributes.pool_created_at).getTime();
  const ageMinutes = (Date.now() - createdAt) / 60_000;
  const txns =
    pool.attributes.transactions.h24.buys +
    pool.attributes.transactions.h24.sells;

  return {
    id: pool.id,
    name: token.attributes.name || pool.attributes.name.split(" / ")[0],
    symbol: token.attributes.symbol,
    address: token.attributes.address,
    poolAddress: pool.attributes.address,
    imageUrl: token.attributes.image_url ?? undefined,
    priceUsd: parseNumber(pool.attributes.base_token_price_usd),
    priceChange24h: parseNumber(pool.attributes.price_change_percentage.h24),
    marketCapUsd: parseNumber(
      pool.attributes.market_cap_usd ?? pool.attributes.fdv_usd,
    ),
    volume24hUsd: parseNumber(pool.attributes.volume_usd.h24),
    liquidityUsd: parseNumber(pool.attributes.reserve_in_usd),
    ageMinutes,
    txns24h: txns,
    dex: pool.id.split("_")[0] ?? "unknown",
  };
}

async function fetchGeckoPools(
  path: string,
): Promise<{ pools: GeckoPool[]; tokens: Map<string, GeckoIncludedToken> }> {
  const separator = path.includes("?") ? "&" : "?";
  const res = await fetch(
    `${GECKO_BASE}${path}${separator}include=base_token,quote_token`,
    {
      headers: { Accept: "application/json" },
      next: { revalidate: 15 },
    },
  );

  if (!res.ok) {
    throw new Error(`GeckoTerminal error: ${res.status}`);
  }

  const json = await res.json();
  const pools: GeckoPool[] = json.data ?? [];
  const included: GeckoIncludedToken[] = json.included ?? [];
  const tokens = new Map(included.map((t) => [t.id, t]));

  return { pools, tokens };
}

export async function fetchTokenFeed(tab: FeedTab): Promise<TokenRow[]> {
  const path =
    tab === "new"
      ? "/networks/solana/new_pools?page=1"
      : "/networks/solana/trending_pools?page=1";

  const { pools, tokens } = await fetchGeckoPools(path);
  let rows = pools
    .map((pool) => tokenFromPool(pool, tokens))
    .filter((row): row is TokenRow => row !== null);

  if (tab === "gainers") {
    rows = rows
      .filter((row) => row.volume24hUsd > 1_000 && row.liquidityUsd > 5_000)
      .sort((a, b) => b.priceChange24h - a.priceChange24h);
  }

  return rows.slice(0, 50);
}

export async function fetchTokenDetail(
  poolAddress: string,
): Promise<TokenDetail | null> {
  const res = await fetch(
    `${GECKO_BASE}/networks/solana/pools/${poolAddress}?include=base_token,quote_token,dex`,
    { headers: { Accept: "application/json" }, next: { revalidate: 15 } },
  );

  if (!res.ok) return null;

  const json = await res.json();
  const pool: GeckoPool | undefined = json.data;
  if (!pool) return null;

  const included: GeckoIncludedToken[] = json.included ?? [];
  const tokens = new Map(included.map((t) => [t.id, t]));
  const row = tokenFromPool(pool, tokens);
  if (!row) return null;

  const baseTokenId = pool.relationships.base_token.data.id;
  const tokenMeta = tokens.get(baseTokenId);

  return {
    ...row,
    fdvUsd: parseNumber(pool.attributes.fdv_usd),
    pairCreatedAt: new Date(pool.attributes.pool_created_at).getTime(),
    website: tokenMeta?.attributes.websites?.[0],
    twitter: tokenMeta?.attributes.twitter_handle,
    telegram: tokenMeta?.attributes.telegram_handle,
  };
}

export async function fetchOhlcv(
  poolAddress: string,
  timeframe: "minute" | "hour" | "day" = "minute",
  aggregate = 5,
  limit = 120,
): Promise<OhlcvCandle[]> {
  const res = await fetch(
    `${GECKO_BASE}/networks/solana/pools/${poolAddress}/ohlcv/${timeframe}?aggregate=${aggregate}&limit=${limit}`,
    { headers: { Accept: "application/json" }, next: { revalidate: 30 } },
  );

  if (!res.ok) return [];

  const json = await res.json();
  const list: number[][] = json.data?.attributes?.ohlcv_list ?? [];

  return list
    .map(([time, open, high, low, close, volume]) => ({
      time,
      open,
      high,
      low,
      close,
      volume,
    }))
    .sort((a, b) => a.time - b.time);
}

export async function searchTokens(query: string): Promise<TokenRow[]> {
  if (!query.trim()) return [];

  const res = await fetch(
    `${GECKO_BASE}/search/pools?query=${encodeURIComponent(query)}&network=solana&page=1&include=base_token,quote_token`,
    { headers: { Accept: "application/json" }, next: { revalidate: 15 } },
  );

  if (!res.ok) return [];

  const json = await res.json();
  const pools: GeckoPool[] = json.data ?? [];
  const included: GeckoIncludedToken[] = json.included ?? [];
  const tokens = new Map(included.map((t) => [t.id, t]));

  return pools
    .map((pool) => tokenFromPool(pool, tokens))
    .filter((row): row is TokenRow => row !== null)
    .slice(0, 20);
}

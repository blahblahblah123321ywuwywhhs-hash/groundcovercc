import type { SpotifyBrowseArtist } from "@/lib/spotify/browse";
import type { TokenRow } from "@/lib/types";

export type CoinBubbleFilter =
  | "all"
  | "marketCap"
  | "volume"
  | "liquidity"
  | "gainers"
  | "losers"
  | "txns"
  | "newest"
  | "price";

export type ArtistBubbleFilter =
  | "monthlyListeners"
  | "followers"
  | "popularity"
  | "name";

export type BubbleCountFilter = "8" | "12" | "20" | "all";

export const COIN_FILTER_OPTIONS: { id: CoinBubbleFilter; label: string }[] = [
  { id: "all", label: "All coins" },
  { id: "marketCap", label: "Highest market cap" },
  { id: "volume", label: "Highest volume" },
  { id: "liquidity", label: "Best liquidity" },
  { id: "gainers", label: "Top gainers" },
  { id: "losers", label: "Top losers" },
  { id: "txns", label: "Most transactions" },
  { id: "newest", label: "Newest launches" },
  { id: "price", label: "Highest price" },
];

export const ARTIST_FILTER_OPTIONS: { id: ArtistBubbleFilter; label: string }[] = [
  { id: "monthlyListeners", label: "Monthly listeners" },
  { id: "followers", label: "Most followers" },
  { id: "popularity", label: "Most popular" },
  { id: "name", label: "A → Z" },
];

export const BUBBLE_COUNT_OPTIONS: { id: BubbleCountFilter; label: string }[] = [
  { id: "8", label: "Top 8" },
  { id: "12", label: "Top 12" },
  { id: "20", label: "Top 20" },
  { id: "all", label: "Show all" },
];

export function filterLabel<T extends string>(
  options: { id: T; label: string }[],
  id: T,
): string {
  return options.find((option) => option.id === id)?.label ?? options[0]!.label;
}

function limitCount<T>(items: T[], countFilter: BubbleCountFilter): T[] {
  if (countFilter === "all") return items;
  return items.slice(0, Number.parseInt(countFilter, 10));
}

export function filterCoinTokens(
  tokens: TokenRow[],
  filter: CoinBubbleFilter,
  countFilter: BubbleCountFilter,
): TokenRow[] {
  const sorted = [...tokens];

  switch (filter) {
    case "marketCap":
      sorted.sort((a, b) => b.marketCapUsd - a.marketCapUsd);
      break;
    case "volume":
      sorted.sort((a, b) => b.volume24hUsd - a.volume24hUsd);
      break;
    case "liquidity":
      sorted.sort((a, b) => b.liquidityUsd - a.liquidityUsd);
      break;
    case "gainers":
      sorted.sort((a, b) => b.priceChange24h - a.priceChange24h);
      break;
    case "losers":
      sorted.sort((a, b) => a.priceChange24h - b.priceChange24h);
      break;
    case "txns":
      sorted.sort((a, b) => b.txns24h - a.txns24h);
      break;
    case "newest":
      sorted.sort((a, b) => a.ageMinutes - b.ageMinutes);
      break;
    case "price":
      sorted.sort((a, b) => b.priceUsd - a.priceUsd);
      break;
    default:
      sorted.sort((a, b) => b.marketCapUsd - a.marketCapUsd);
      break;
  }

  return limitCount(sorted, countFilter);
}

export function filterArtists(
  artists: SpotifyBrowseArtist[],
  filter: ArtistBubbleFilter,
  countFilter: BubbleCountFilter,
): SpotifyBrowseArtist[] {
  const sorted = [...artists];

  switch (filter) {
    case "followers":
      sorted.sort((a, b) => (b.followers ?? 0) - (a.followers ?? 0));
      break;
    case "popularity":
      sorted.sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));
      break;
    case "name":
      sorted.sort((a, b) => a.name.localeCompare(b.name));
      break;
    default:
      sorted.sort((a, b) => (b.monthlyListeners ?? 0) - (a.monthlyListeners ?? 0));
      break;
  }

  return limitCount(sorted, countFilter);
}

export function coinBubbleSizeValue(token: TokenRow, filter: CoinBubbleFilter): number {
  switch (filter) {
    case "volume":
      return token.volume24hUsd;
    case "liquidity":
      return token.liquidityUsd;
    case "gainers":
      return Math.max(token.priceChange24h, 0);
    case "losers":
      return Math.abs(Math.min(token.priceChange24h, 0));
    case "txns":
      return token.txns24h;
    case "newest":
      return 1 / (token.ageMinutes + 1);
    case "price":
      return token.priceUsd;
    case "all":
    case "marketCap":
    default:
      return token.marketCapUsd;
  }
}

export function artistBubbleSizeValue(
  artist: SpotifyBrowseArtist,
  filter: ArtistBubbleFilter,
): number {
  switch (filter) {
    case "followers":
      return artist.followers ?? 0;
    case "popularity":
      return artist.popularity ?? 0;
    case "name":
      return artist.monthlyListeners ?? artist.followers ?? artist.popularity ?? 1;
    default:
      return artist.monthlyListeners ?? artist.followers ?? 0;
  }
}

export function artistBubbleCaption(
  artist: SpotifyBrowseArtist,
  filter: ArtistBubbleFilter,
): string {
  switch (filter) {
    case "followers":
      return artist.followers != null ? `${formatShort(artist.followers)} followers` : artist.genreLabel;
    case "popularity":
      return artist.popularity != null ? `${artist.popularity} pop score` : artist.genreLabel;
    case "name":
      return artist.genreLabel;
    default:
      return artist.monthlyListeners != null
        ? `${formatShort(artist.monthlyListeners)} listeners`
        : artist.genreLabel;
  }
}

function formatShort(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(value);
}

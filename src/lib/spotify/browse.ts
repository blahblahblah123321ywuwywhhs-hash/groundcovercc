import {
  artistMatchesGenre,
  getSpotifyGenreOption,
  primaryGenreLabel,
  type SpotifyGenreOption,
} from "@/lib/spotify/genres";

const API_BASE = "https://api.spotify.com/v1";

export interface SpotifyBrowseArtist {
  id: string;
  name: string;
  imageUrl: string | null;
  genres: string[];
  genreLabel: string;
  followers: number | null;
  monthlyListeners: number | null;
  popularity: number | null;
  url: string;
}

interface SpotifySearchArtist {
  id: string;
  name: string;
  genres?: string[];
  followers?: { total?: number };
  popularity?: number;
  images?: Array<{ url?: string }>;
  external_urls?: { spotify?: string };
}

const FALLBACK_ARTISTS: SpotifyBrowseArtist[] = [
  {
    id: "fallback-drake",
    name: "Drake",
    imageUrl: null,
    genres: ["canadian hip hop", "hip hop", "pop rap"],
    genreLabel: "Hip-Hop",
    followers: 98000000,
    monthlyListeners: 78000000,
    popularity: 99,
    url: "https://open.spotify.com/artist/3TVXtAsR1Inumwj472S9r4",
  },
  {
    id: "fallback-travis",
    name: "Travis Scott",
    imageUrl: null,
    genres: ["rap", "hip hop"],
    genreLabel: "Hip-Hop",
    followers: 38000000,
    monthlyListeners: 72000000,
    popularity: 96,
    url: "https://open.spotify.com/artist/0Y5tJX1MQlPlqiwlOH1tJY",
  },
  {
    id: "fallback-future",
    name: "Future",
    imageUrl: null,
    genres: ["rap", "trap"],
    genreLabel: "Trap",
    followers: 22000000,
    monthlyListeners: 45000000,
    popularity: 94,
    url: "https://open.spotify.com/artist/1RyvyyVT3fQ22Safk25fNX",
  },
  {
    id: "fallback-doja",
    name: "Doja Cat",
    imageUrl: null,
    genres: ["pop", "rap"],
    genreLabel: "Pop Rap",
    followers: 31000000,
    monthlyListeners: 68000000,
    popularity: 93,
    url: "https://open.spotify.com/artist/5cj0lLjcoR7YOSRnhm9tYW",
  },
  {
    id: "fallback-sza",
    name: "SZA",
    imageUrl: null,
    genres: ["r&b", "neo soul"],
    genreLabel: "R&B",
    followers: 24000000,
    monthlyListeners: 55000000,
    popularity: 92,
    url: "https://open.spotify.com/artist/7tYKF4w9nC0yJhJlR1XxXx",
  },
  {
    id: "fallback-pop-smoke",
    name: "Pop Smoke",
    imageUrl: null,
    genres: ["drill", "hip hop"],
    genreLabel: "Drill",
    followers: 18000000,
    monthlyListeners: 32000000,
    popularity: 88,
    url: "https://open.spotify.com/artist/0MhH20ps8UKybbRTHOPFkb",
  },
  {
    id: "fallback-bad-bunny",
    name: "Bad Bunny",
    imageUrl: null,
    genres: ["reggaeton", "latin", "urbano latino"],
    genreLabel: "Latin",
    followers: 82000000,
    monthlyListeners: 95000000,
    popularity: 98,
    url: "https://open.spotify.com/artist/4q3ewBCX7sLwd24euu5DfX",
  },
  {
    id: "fallback-tyler",
    name: "Tyler, The Creator",
    imageUrl: null,
    genres: ["alternative hip hop", "hip hop"],
    genreLabel: "Alternative",
    followers: 19000000,
    monthlyListeners: 28000000,
    popularity: 91,
    url: "https://open.spotify.com/artist/4V8LLVI7PbaPR0K2TGSxFF",
  },
  {
    id: "fallback-lil-baby",
    name: "Lil Baby",
    imageUrl: null,
    genres: ["rap", "trap"],
    genreLabel: "Trap",
    followers: 17000000,
    monthlyListeners: 41000000,
    popularity: 90,
    url: "https://open.spotify.com/artist/5f7VJjfbwm532GiveGC0ZK",
  },
  {
    id: "fallback-morgan",
    name: "Morgan Wallen",
    imageUrl: null,
    genres: ["country"],
    genreLabel: "Country",
    followers: 12000000,
    monthlyListeners: 48000000,
    popularity: 89,
    url: "https://open.spotify.com/artist/4oUHIQIBe0LHzYfvXn4Tcy",
  },
];

async function getSpotifyAccessToken(): Promise<string | null> {
  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;

  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });

  if (!response.ok) return null;
  const json = (await response.json()) as { access_token?: string };
  return json.access_token ?? null;
}

function estimateMonthlyListeners(followers: number | null, popularity: number | null): number | null {
  if (followers != null && followers > 0) {
    return Math.round(followers * (popularity != null ? 0.8 + popularity / 200 : 1.1));
  }
  if (popularity != null) return popularity * 500_000;
  return null;
}

function mapSearchArtist(artist: SpotifySearchArtist, option: SpotifyGenreOption): SpotifyBrowseArtist {
  const genres = artist.genres ?? [];
  const followers = artist.followers?.total ?? null;
  const popularity = artist.popularity ?? null;
  return {
    id: artist.id,
    name: artist.name,
    imageUrl: artist.images?.[0]?.url ?? null,
    genres,
    genreLabel: primaryGenreLabel(genres) || option.label,
    followers,
    monthlyListeners: estimateMonthlyListeners(followers, popularity),
    popularity,
    url: artist.external_urls?.spotify ?? `https://open.spotify.com/artist/${artist.id}`,
  };
}

function fallbackArtistsForGenre(genreId: string, limit: number): SpotifyBrowseArtist[] {
  const option = getSpotifyGenreOption(genreId);
  const shuffled = [...FALLBACK_ARTISTS].sort(() => Math.random() - 0.5);
  const matched = shuffled.filter((artist) => artistMatchesGenre(artist.genres, option));
  const pool = matched.length >= limit ? matched : shuffled;
  return pool.slice(0, limit).map((artist) => ({
    ...artist,
    genreLabel: artistMatchesGenre(artist.genres, option) ? option.label : artist.genreLabel,
  }));
}

export async function fetchSpotifyArtistsByGenre(
  genreId: string,
  limit = 12,
): Promise<{ artists: SpotifyBrowseArtist[]; source: "spotify" | "fallback" }> {
  const option = getSpotifyGenreOption(genreId);
  const token = await getSpotifyAccessToken();

  if (!token) {
    return { artists: fallbackArtistsForGenre(genreId, limit), source: "fallback" };
  }

  const offset = Math.floor(Math.random() * 6) * 10;
  const params = new URLSearchParams({
    q: option.searchQuery,
    type: "artist",
    limit: "50",
    offset: String(offset),
  });

  try {
    const response = await fetch(`${API_BASE}/search?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    if (!response.ok) {
      return { artists: fallbackArtistsForGenre(genreId, limit), source: "fallback" };
    }

    const json = (await response.json()) as { artists?: { items?: SpotifySearchArtist[] } };
    const items = json.artists?.items ?? [];
    const matched = items.filter((artist) => artistMatchesGenre(artist.genres ?? [], option));
    const pool = (matched.length >= limit ? matched : items).slice(0, limit);

    if (pool.length === 0) {
      return { artists: fallbackArtistsForGenre(genreId, limit), source: "fallback" };
    }

    return {
      artists: pool.map((artist) => mapSearchArtist(artist, option)),
      source: "spotify",
    };
  } catch {
    return { artists: fallbackArtistsForGenre(genreId, limit), source: "fallback" };
  }
}

function fallbackArtistsByQuery(query: string, limit: number): SpotifyBrowseArtist[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];

  return FALLBACK_ARTISTS.filter(
    (artist) =>
      artist.name.toLowerCase().includes(needle) ||
      artist.genres.some((genre) => genre.toLowerCase().includes(needle)),
  ).slice(0, limit);
}

export async function searchSpotifyArtists(
  query: string,
  limit = 12,
): Promise<{ artists: SpotifyBrowseArtist[]; source: "spotify" | "fallback" }> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { artists: [], source: "fallback" };
  }

  const token = await getSpotifyAccessToken();
  const defaultOption = getSpotifyGenreOption("hip-hop");

  if (!token) {
    return { artists: fallbackArtistsByQuery(trimmed, limit), source: "fallback" };
  }

  const params = new URLSearchParams({
    q: trimmed,
    type: "artist",
    limit: String(Math.min(Math.max(limit, 1), 20)),
  });

  try {
    const response = await fetch(`${API_BASE}/search?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    if (!response.ok) {
      return { artists: fallbackArtistsByQuery(trimmed, limit), source: "fallback" };
    }

    const json = (await response.json()) as { artists?: { items?: SpotifySearchArtist[] } };
    const items = json.artists?.items ?? [];

    if (items.length === 0) {
      return { artists: fallbackArtistsByQuery(trimmed, limit), source: "fallback" };
    }

    return {
      artists: items.slice(0, limit).map((artist) => mapSearchArtist(artist, defaultOption)),
      source: "spotify",
    };
  } catch {
    return { artists: fallbackArtistsByQuery(trimmed, limit), source: "fallback" };
  }
}

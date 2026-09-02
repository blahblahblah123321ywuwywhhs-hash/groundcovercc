import { parseSpotifyArtistId } from "@/lib/spotify/client";
import { getArtistSynopsis, type ArtistSynopsis } from "@/lib/spotify/synopsis";
import { primaryGenreLabel } from "@/lib/spotify/genres";

const API_BASE = "https://api.spotify.com/v1";

export interface ArtistTopTrack {
  id: string;
  name: string;
  album: string;
  imageUrl: string | null;
  url: string;
}

export interface ArtistDetail {
  spotifyId: string;
  name: string;
  imageUrl: string | null;
  genres: string[];
  genreLabel: string;
  followers: number | null;
  monthlyListeners: number | null;
  popularity: number | null;
  url: string;
  synopsis: ArtistSynopsis;
  topTracks: ArtistTopTrack[];
  source: "spotify" | "fallback";
}

interface SpotifyArtistResponse {
  id?: string;
  name?: string;
  genres?: string[];
  followers?: { total?: number };
  popularity?: number;
  images?: Array<{ url?: string }>;
  external_urls?: { spotify?: string };
}

interface SpotifyTopTracksResponse {
  tracks?: Array<{
    id?: string;
    name?: string;
    external_urls?: { spotify?: string };
    album?: {
      name?: string;
      images?: Array<{ url?: string }>;
    };
  }>;
}

let cachedToken: { value: string; expiresAt: number } | null = null;

async function getSpotifyAccessToken(): Promise<string | null> {
  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;

  if (cachedToken && Date.now() < cachedToken.expiresAt - 30_000) {
    return cachedToken.value;
  }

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

  const json = (await response.json()) as { access_token?: string; expires_in?: number };
  if (!json.access_token) return null;

  cachedToken = {
    value: json.access_token,
    expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000,
  };

  return cachedToken.value;
}

function estimateMonthlyListeners(followers: number | null, popularity: number | null): number | null {
  if (followers != null && followers > 0) {
    return Math.round(followers * (popularity != null ? 0.8 + popularity / 200 : 1.1));
  }
  if (popularity != null) return popularity * 500_000;
  return null;
}

async function fetchMonthlyListenersFromPublicPage(artistId: string): Promise<number | null> {
  try {
    const response = await fetch(`https://open.spotify.com/artist/${artistId}`, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
      },
      cache: "no-store",
    });

    if (!response.ok) return null;

    const html = await response.text();
    const jsonMatch = html.match(/"monthlyListeners"\s*:\s*(\d+)/);
    if (jsonMatch) return Number(jsonMatch[1]);

    const textMatch = html.match(/([\d,]+)\s+monthly listeners/i);
    if (textMatch) return Number(textMatch[1].replace(/,/g, ""));

    return null;
  } catch {
    return null;
  }
}

async function fetchSpotifyArtist(artistId: string, token: string): Promise<SpotifyArtistResponse | null> {
  const response = await fetch(`${API_BASE}/artists/${artistId}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!response.ok) return null;
  return (await response.json()) as SpotifyArtistResponse;
}

async function fetchSpotifyTopTracks(artistId: string, token: string): Promise<ArtistTopTrack[]> {
  const response = await fetch(`${API_BASE}/artists/${artistId}/top-tracks?market=US`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!response.ok) return [];

  const json = (await response.json()) as SpotifyTopTracksResponse;
  return (json.tracks ?? [])
    .filter((track) => track.id && track.name)
    .slice(0, 5)
    .map((track) => ({
      id: track.id!,
      name: track.name!,
      album: track.album?.name ?? "Single",
      imageUrl: track.album?.images?.[0]?.url ?? null,
      url: track.external_urls?.spotify ?? `https://open.spotify.com/track/${track.id}`,
    }));
}

const FALLBACK_TOP_TRACKS: Record<string, ArtistTopTrack[]> = {
  "3TVXtAsR1Inumwj472S9r4": [
    { id: "t1", name: "One Dance", album: "Views", imageUrl: null, url: "https://open.spotify.com/track/0wwPcA6wtMf6HP7f11ifxZ" },
    { id: "t2", name: "God's Plan", album: "Scorpion", imageUrl: null, url: "https://open.spotify.com/track/6DCZcSspjsKoFjzjrWoD5K" },
    { id: "t3", name: "Hotline Bling", album: "Views", imageUrl: null, url: "https://open.spotify.com/track/0wwPcA6wtMf6HP7f11ifxZ" },
    { id: "t4", name: "Passionfruit", album: "More Life", imageUrl: null, url: "https://open.spotify.com/track/5mCPDVBb16L4XQiDII8iF7" },
    { id: "t5", name: "Nice For What", album: "Scorpion", imageUrl: null, url: "https://open.spotify.com/track/1zBfeUEQ6G5u1V9jj2dJ1A" },
  ],
};

function fallbackTopTracks(spotifyId: string, name: string): ArtistTopTrack[] {
  if (FALLBACK_TOP_TRACKS[spotifyId]) return FALLBACK_TOP_TRACKS[spotifyId]!;
  return [
    { id: "f1", name: `${name} — Top track`, album: "Singles", imageUrl: null, url: `https://open.spotify.com/artist/${spotifyId}` },
    { id: "f2", name: `${name} — Fan favorite`, album: "Album era", imageUrl: null, url: `https://open.spotify.com/artist/${spotifyId}` },
  ];
}

export async function fetchArtistDetail(input: string): Promise<ArtistDetail | null> {
  const spotifyId = parseSpotifyArtistId(input);
  if (!spotifyId) return null;

  const token = await getSpotifyAccessToken();
  const [artistJson, monthlyListeners, topTracksFromApi] = await Promise.all([
    token ? fetchSpotifyArtist(spotifyId, token) : Promise.resolve(null),
    fetchMonthlyListenersFromPublicPage(spotifyId),
    token ? fetchSpotifyTopTracks(spotifyId, token) : Promise.resolve([]),
  ]);

  const name = artistJson?.name ?? "Artist";
  const genres = artistJson?.genres ?? [];
  const followers = artistJson?.followers?.total ?? null;
  const popularity = artistJson?.popularity ?? null;
  const estimatedListeners = estimateMonthlyListeners(followers, popularity);

  return {
    spotifyId,
    name,
    imageUrl: artistJson?.images?.[0]?.url ?? null,
    genres,
    genreLabel: primaryGenreLabel(genres) || "Music",
    followers,
    monthlyListeners: monthlyListeners ?? estimatedListeners,
    popularity,
    url: artistJson?.external_urls?.spotify ?? `https://open.spotify.com/artist/${spotifyId}`,
    synopsis: getArtistSynopsis(spotifyId, name, genres),
    topTracks:
      topTracksFromApi.length > 0 ? topTracksFromApi : fallbackTopTracks(spotifyId, name),
    source: artistJson ? "spotify" : "fallback",
  };
}

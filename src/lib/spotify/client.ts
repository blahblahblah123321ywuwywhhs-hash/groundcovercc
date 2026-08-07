import type { SpotifyArtistSnapshot } from "@/lib/users/types";

const TOKEN_URL = "https://accounts.spotify.com/api/token";
const API_BASE = "https://api.spotify.com/v1";

let cachedToken: { value: string; expiresAt: number } | null = null;

export function parseSpotifyArtistId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^[a-zA-Z0-9]{22}$/.test(trimmed)) return trimmed;

  const uriMatch = trimmed.match(/spotify:artist:([a-zA-Z0-9]{22})/i);
  if (uriMatch) return uriMatch[1];

  const urlMatch = trimmed.match(/open\.spotify\.com\/artist\/([a-zA-Z0-9]{22})/i);
  if (urlMatch) return urlMatch[1];

  return null;
}

async function getSpotifyAccessToken(): Promise<string | null> {
  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;

  if (cachedToken && Date.now() < cachedToken.expiresAt - 30_000) {
    return cachedToken.value;
  }

  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const response = await fetch(TOKEN_URL, {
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

async function fetchOfficialArtist(
  artistId: string,
): Promise<{ name: string; followers: number | null; imageUrl: string | null } | null> {
  const token = await getSpotifyAccessToken();
  if (!token) return null;

  const response = await fetch(`${API_BASE}/artists/${artistId}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (!response.ok) return null;

  const json = (await response.json()) as {
    name?: string;
    followers?: { total?: number };
    images?: Array<{ url?: string }>;
  };

  return {
    name: json.name ?? "Unknown artist",
    followers: json.followers?.total ?? null,
    imageUrl: json.images?.[0]?.url ?? null,
  };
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

export async function fetchSpotifyArtistSnapshot(
  input: string,
): Promise<SpotifyArtistSnapshot> {
  const artistId = parseSpotifyArtistId(input);
  if (!artistId) {
    throw new Error("Invalid Spotify artist link or ID.");
  }

  const official = await fetchOfficialArtist(artistId);
  const monthlyListeners = await fetchMonthlyListenersFromPublicPage(artistId);

  return {
    artistId,
    artistUrl: `https://open.spotify.com/artist/${artistId}`,
    name: official?.name ?? "Spotify Artist",
    imageUrl: official?.imageUrl ?? null,
    followers: official?.followers ?? null,
    monthlyListeners,
    fetchedAt: Date.now(),
  };
}

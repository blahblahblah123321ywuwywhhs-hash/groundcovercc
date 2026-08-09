import { z } from "zod";

function hostMatches(url: string, hosts: string[]): boolean {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    return hosts.includes(host);
  } catch {
    return false;
  }
}

export function normalizeInstagram(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    if (!hostMatches(trimmed, ["instagram.com"])) return null;
    return trimmed.replace(/\/+$/, "");
  }

  const handle = trimmed.replace(/^@/, "");
  if (!/^[A-Za-z0-9._]{1,30}$/.test(handle)) return null;
  return `https://instagram.com/${handle}`;
}

export function normalizeSoundcloud(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    if (!hostMatches(trimmed, ["soundcloud.com", "m.soundcloud.com"])) return null;
    return trimmed.replace(/\/+$/, "");
  }

  const handle = trimmed.replace(/^@/, "");
  if (!/^[A-Za-z0-9-_]{1,50}$/.test(handle)) return null;
  return `https://soundcloud.com/${handle}`;
}

export function normalizeSpotifyProfile(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    if (!hostMatches(trimmed, ["open.spotify.com", "spotify.com"])) return null;
    return trimmed.replace(/\/+$/, "");
  }

  if (trimmed.startsWith("spotify:")) return null;
  return null;
}

function socialSchema(
  normalize: (value: string) => string | null,
  message: string,
) {
  return z
    .string()
    .trim()
    .max(200)
    .nullable()
    .optional()
    .refine((value) => value == null || value === "" || normalize(value) !== null, message)
    .transform((value) => {
      if (value == null || value === "") return null;
      return normalize(value);
    });
}

export const profileInstagramSchema = socialSchema(
  normalizeInstagram,
  "Invalid Instagram handle or URL.",
);

export const profileSoundcloudSchema = socialSchema(
  normalizeSoundcloud,
  "Invalid SoundCloud handle or URL.",
);

export const profileSpotifySchema = socialSchema(
  normalizeSpotifyProfile,
  "Invalid Spotify profile URL.",
);

export function resolvePublicSpotifyUrl(user: {
  spotify?: string | null;
  spotifyArtistUrl?: string | null;
}): string | null {
  return user.spotify ?? user.spotifyArtistUrl ?? null;
}

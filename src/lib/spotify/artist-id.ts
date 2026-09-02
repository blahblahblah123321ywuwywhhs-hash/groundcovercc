import type { SpotifyBrowseArtist } from "@/lib/spotify/browse";
import { parseSpotifyArtistId } from "@/lib/spotify/client";

export function resolveArtistRouteId(
  artist: Pick<SpotifyBrowseArtist, "id" | "url">,
): string {
  const fromUrl = parseSpotifyArtistId(artist.url);
  if (fromUrl) return fromUrl;
  if (artist.id.startsWith("fallback-")) {
    return artist.id.replace(/^fallback-/, "");
  }
  return artist.id;
}

export function artistRoutePath(artist: Pick<SpotifyBrowseArtist, "id" | "url">): string {
  return `/artist/${resolveArtistRouteId(artist)}`;
}

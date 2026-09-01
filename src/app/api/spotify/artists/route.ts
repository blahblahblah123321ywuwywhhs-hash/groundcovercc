import { NextRequest, NextResponse } from "next/server";
import { fetchSpotifyArtistsByGenre } from "@/lib/spotify/browse";
import { getSpotifyGenreOption } from "@/lib/spotify/genres";
import { jsonError, rateLimit } from "@/lib/security/api-guard";

export async function GET(request: NextRequest) {
  const limited = rateLimit(request, "spotify-browse", 30);
  if (limited) return limited;

  const genre = request.nextUrl.searchParams.get("genre")?.trim() || "hip-hop";
  const option = getSpotifyGenreOption(genre);

  try {
    const { artists, source } = await fetchSpotifyArtistsByGenre(option.id, 12);
    return NextResponse.json({
      genre: { id: option.id, label: option.label },
      artists,
      source,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Spotify browse failed.";
    return jsonError(message, 500);
  }
}

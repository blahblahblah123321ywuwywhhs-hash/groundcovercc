import { NextRequest, NextResponse } from "next/server";
import { searchSpotifyArtists } from "@/lib/spotify/browse";
import { jsonError, rateLimit } from "@/lib/security/api-guard";

export async function GET(request: NextRequest) {
  const limited = rateLimit(request, "spotify-search", 40);
  if (limited) return limited;

  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  const limitParam = Number.parseInt(request.nextUrl.searchParams.get("limit") ?? "12", 10);
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 20) : 12;

  if (!query) {
    return NextResponse.json({ artists: [], source: "fallback" });
  }

  try {
    const { artists, source } = await searchSpotifyArtists(query, limit);
    return NextResponse.json({ artists, source, query });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Artist search failed.";
    return jsonError(message, 500);
  }
}

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { fetchSpotifyArtistSnapshot } from "@/lib/spotify/client";
import { jsonError, rateLimit } from "@/lib/security/api-guard";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return jsonError("Unauthorized", 401);
  }

  const limited = rateLimit(request, session.user.id, 20);
  if (limited) return limited;

  const spotifyUrl = request.nextUrl.searchParams.get("url")?.trim();
  if (!spotifyUrl) {
    return jsonError("Missing Spotify artist URL or ID.");
  }

  try {
    const artist = await fetchSpotifyArtistSnapshot(spotifyUrl);
    return NextResponse.json({ artist });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Spotify lookup failed.";
    return jsonError(message, 400);
  }
}

import { NextResponse } from "next/server";
import { SPOTIFY_GENRE_OPTIONS } from "@/lib/spotify/genres";

export async function GET() {
  return NextResponse.json({
    genres: SPOTIFY_GENRE_OPTIONS.map(({ id, label }) => ({ id, label })),
  });
}

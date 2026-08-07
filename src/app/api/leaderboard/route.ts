import { NextRequest, NextResponse } from "next/server";
import {
  fetchHoardedLeaderboard,
  fetchTopHoldersLeaderboard,
} from "@/lib/demo/leaderboard";
import type { LeaderboardMode } from "@/lib/demo/types";
import { rateLimit, requireAuth } from "@/lib/security/api-guard";

export async function GET(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 60);
  if (limited) return limited;

  const mode = (request.nextUrl.searchParams.get("mode") ?? "hoarded") as LeaderboardMode;

  if (mode === "holders") {
    const entries = await fetchTopHoldersLeaderboard();
    return NextResponse.json({ mode, entries });
  }

  const entries = await fetchHoardedLeaderboard();
  return NextResponse.json({ mode: "hoarded", entries });
}

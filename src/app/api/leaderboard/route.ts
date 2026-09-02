import { NextRequest, NextResponse } from "next/server";
import { fetchKolLeaderboard } from "@/lib/demo/kol-leaderboard";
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

  const mode = (request.nextUrl.searchParams.get("mode") ?? "kol") as LeaderboardMode;
  const limitParam = Number.parseInt(request.nextUrl.searchParams.get("limit") ?? "100", 10);
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 100) : 100;

  if (mode === "holders") {
    const entries = await fetchTopHoldersLeaderboard();
    return NextResponse.json({ mode, entries });
  }

  if (mode === "hoarded") {
    const entries = await fetchHoardedLeaderboard();
    return NextResponse.json({ mode, entries });
  }

  const entries = await fetchKolLeaderboard(limit);
  return NextResponse.json({ mode: "kol", entries });
}

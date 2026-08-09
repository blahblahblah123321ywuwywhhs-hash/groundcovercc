import { NextRequest, NextResponse } from "next/server";
import { generateDemoOhlcv, DEMO_TOKEN } from "@/lib/demo/demo-coin";
import type { ChartTimeframe } from "@/lib/demo/types";
import { getDemoHoldersForCoin, fetchTopHoldersLeaderboard } from "@/lib/demo/leaderboard";
import { DEMO_MINT } from "@/lib/demo/demo-coin";
import { jsonError, rateLimit, requireAuth } from "@/lib/security/api-guard";

const TIMEFRAMES: ChartTimeframe[] = ["5m", "15m", "1h", "4h", "1D"];

export async function GET(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 60);
  if (limited) return limited;

  const timeframeParam = request.nextUrl.searchParams.get("timeframe") ?? "5m";
  const timeframe = TIMEFRAMES.includes(timeframeParam as ChartTimeframe)
    ? (timeframeParam as ChartTimeframe)
    : "5m";

  const candles = generateDemoOhlcv(timeframe);
  const holders = getDemoHoldersForCoin(DEMO_MINT);
  const leaderboard = await fetchTopHoldersLeaderboard();

  return NextResponse.json({
    token: DEMO_TOKEN,
    candles,
    timeframe,
    holders,
    leaderboardPreview: leaderboard.slice(0, 5),
  });
}

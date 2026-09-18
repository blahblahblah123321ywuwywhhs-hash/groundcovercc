import { NextRequest, NextResponse } from "next/server";
import { generateDemoOhlcv, DEMO_TOKEN } from "@/lib/demo/demo-coin";
import { getDemoHolders, getHolderStats } from "@/lib/demo/holders";
import type { ChartTimeframe } from "@/lib/demo/types";
import { CHART_TIMEFRAME_LABELS } from "@/lib/chart/timeframes";
import { fetchKolLeaderboard } from "@/lib/demo/kol-leaderboard";
import { buildAudienceMapPayload } from "@/lib/audience/personas";
import { generateDemoTrades } from "@/lib/demo/trades";
import { jsonError, rateLimit, requireAuth } from "@/lib/security/api-guard";

const TIMEFRAMES = CHART_TIMEFRAME_LABELS;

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
  const holders = getDemoHolders();
  const stats = getHolderStats(holders);
  const trades = generateDemoTrades(20, DEMO_TOKEN.priceUsd);
  const leaderboard = await fetchKolLeaderboard(5);

  return NextResponse.json({
    token: DEMO_TOKEN,
    candles,
    timeframe,
    holders,
    trades,
    stats,
    leaderboardPreview: leaderboard.slice(0, 5),
    audienceMap: buildAudienceMapPayload(),
  });
}

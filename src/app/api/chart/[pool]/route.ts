import { NextRequest, NextResponse } from "next/server";
import { getTimeframeConfig, isDemoOnlyTimeframe } from "@/lib/chart/timeframes";
import type { ChartTimeframe } from "@/lib/demo/types";
import { fetchOhlcv } from "@/lib/gecko";
import { jsonError, rateLimit, requireAuth } from "@/lib/security/api-guard";

const VALID_TIMEFRAMES = new Set<ChartTimeframe>([
  "1s",
  "1m",
  "5m",
  "15m",
  "1h",
  "4h",
  "1D",
]);

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ pool: string }> },
) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 120);
  if (limited) return limited;

  const { pool } = await context.params;
  const poolAddress = pool?.trim();
  if (!poolAddress) return jsonError("Missing pool address.");

  const timeframeRaw = request.nextUrl.searchParams.get("timeframe") ?? "5m";
  let timeframe: ChartTimeframe = VALID_TIMEFRAMES.has(timeframeRaw as ChartTimeframe)
    ? (timeframeRaw as ChartTimeframe)
    : "5m";

  if (isDemoOnlyTimeframe(timeframe)) {
    timeframe = "1m";
  }

  const config = getTimeframeConfig(timeframe);
  const candles = await fetchOhlcv(
    poolAddress,
    config.geckoUnit,
    config.aggregate,
    config.limit,
  );

  return NextResponse.json({ candles, timeframe });
}

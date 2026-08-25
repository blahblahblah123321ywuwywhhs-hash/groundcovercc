import { NextRequest, NextResponse } from "next/server";
import { candlesToUdfHistory, fetchTvBars } from "@/lib/chart/tradingview-udf";
import { jsonError, rateLimit, requireAuth } from "@/lib/security/api-guard";

export async function GET(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 120);
  if (limited) return limited;

  const symbol = request.nextUrl.searchParams.get("symbol")?.trim();
  const resolution = request.nextUrl.searchParams.get("resolution")?.trim() ?? "5";
  const from = Number(request.nextUrl.searchParams.get("from"));
  const to = Number(request.nextUrl.searchParams.get("to"));

  if (!symbol) return jsonError("Missing symbol.");
  if (!Number.isFinite(from) || !Number.isFinite(to)) return jsonError("Invalid range.");

  try {
    const candles = await fetchTvBars(symbol, resolution, from, to);
    return NextResponse.json(candlesToUdfHistory(candles));
  } catch (error) {
    const message = error instanceof Error ? error.message : "History unavailable.";
    return NextResponse.json({ s: "error", errmsg: message }, { status: 502 });
  }
}

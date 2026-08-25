import { NextRequest, NextResponse } from "next/server";
import { buildSymbolInfo } from "@/lib/chart/tradingview-udf";
import { jsonError, rateLimit, requireAuth } from "@/lib/security/api-guard";

export async function GET(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 120);
  if (limited) return limited;

  const symbol = request.nextUrl.searchParams.get("symbol")?.trim();
  if (!symbol) return jsonError("Missing symbol.");

  return NextResponse.json(buildSymbolInfo(symbol));
}

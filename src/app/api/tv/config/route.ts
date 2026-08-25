import { NextRequest, NextResponse } from "next/server";
import { TV_SUPPORTED_RESOLUTIONS } from "@/lib/chart/tradingview-udf";
import { rateLimit, requireAuth } from "@/lib/security/api-guard";

export async function GET(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 120);
  if (limited) return limited;

  return NextResponse.json({
    supported_resolutions: [...TV_SUPPORTED_RESOLUTIONS],
    supports_group_request: false,
    supports_marks: false,
    supports_search: true,
    supports_timescale_marks: false,
  });
}

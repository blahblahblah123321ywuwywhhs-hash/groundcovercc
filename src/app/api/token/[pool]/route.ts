import { NextRequest, NextResponse } from "next/server";
import { fetchOhlcv, fetchTokenDetail } from "@/lib/gecko";
import { jsonError, rateLimit, requireAuth } from "@/lib/security/api-guard";
import { sanitizeMintParam } from "@/lib/security/validation";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ pool: string }> },
) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId);
  if (limited) return limited;

  const { pool: rawPool } = await params;
  const pool = sanitizeMintParam(rawPool);

  if (!pool) {
    return jsonError("Invalid pool address");
  }

  const includeChart = request.nextUrl.searchParams.get("chart") === "1";

  try {
    const token = await fetchTokenDetail(pool);
    if (!token) {
      return NextResponse.json({ error: "Token not found" }, { status: 404 });
    }

    const chart = includeChart ? await fetchOhlcv(pool) : undefined;
    return NextResponse.json({ token, chart });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch token";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

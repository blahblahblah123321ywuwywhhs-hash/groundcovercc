import { NextRequest, NextResponse } from "next/server";
import { fetchInsightXClusters } from "@/lib/insightx/clusters";
import { jsonError, rateLimit } from "@/lib/security/api-guard";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ mint: string }> },
) {
  const limited = rateLimit(request, "insightx-clusters", 120);
  if (limited) return limited;

  const { mint } = await context.params;
  const address = mint?.trim();
  if (!address) return jsonError("Missing mint address.");

  try {
    const payload = await fetchInsightXClusters(address);
    return NextResponse.json(payload);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "InsightX clusters unavailable.", 502);
  }
}

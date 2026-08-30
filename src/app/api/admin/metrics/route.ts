import { NextRequest, NextResponse } from "next/server";
import { getAdminPlatformMetrics } from "@/lib/payouts/metrics";
import { rateLimit, requireAdmin } from "@/lib/security/api-guard";

export async function GET(request: NextRequest) {
  const adminResult = await requireAdmin();
  if (!adminResult.ok) return adminResult.response;

  const limited = rateLimit(request, adminResult.session.userId, 60);
  if (limited) return limited;

  const metrics = await getAdminPlatformMetrics();
  return NextResponse.json(metrics);
}

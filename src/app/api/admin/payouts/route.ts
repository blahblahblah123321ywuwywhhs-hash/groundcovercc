import { NextRequest, NextResponse } from "next/server";
import { getPlatformEarnings } from "@/lib/payouts/earnings";
import { getStripePayoutStatus } from "@/lib/payouts/stripe";
import { rateLimit, requireAdmin } from "@/lib/security/api-guard";

export async function GET(request: NextRequest) {
  const adminResult = await requireAdmin();
  if (!adminResult.ok) return adminResult.response;

  const limited = rateLimit(request, adminResult.session.userId, 60);
  if (limited) return limited;

  const [earnings, stripe] = await Promise.all([
    getPlatformEarnings(),
    getStripePayoutStatus(),
  ]);

  return NextResponse.json({ earnings, stripe });
}

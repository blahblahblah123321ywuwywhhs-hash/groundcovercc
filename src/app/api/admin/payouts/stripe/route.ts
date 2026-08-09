import { NextRequest, NextResponse } from "next/server";
import {
  createStripeConnectOnboardingUrl,
  createStripeDashboardUrl,
  isStripeConfigured,
} from "@/lib/payouts/stripe";
import { jsonError, rateLimit, readJsonBody, requireAdmin } from "@/lib/security/api-guard";

export async function POST(request: NextRequest) {
  const adminResult = await requireAdmin();
  if (!adminResult.ok) return adminResult.response;

  const limited = rateLimit(request, adminResult.session.userId, 20);
  if (limited) return limited;

  if (!isStripeConfigured()) {
    return jsonError(
      "Stripe is not configured. Add STRIPE_SECRET_KEY to Vercel and redeploy.",
      503,
    );
  }

  const bodyResult = await readJsonBody<{ action?: string }>(request);
  if (!bodyResult.ok) return bodyResult.response;

  const action = bodyResult.data.action ?? "connect";

  try {
    if (action === "dashboard") {
      const url = await createStripeDashboardUrl();
      return NextResponse.json({ url });
    }

    const { url, accountId } = await createStripeConnectOnboardingUrl(adminResult.email);
    return NextResponse.json({ url, accountId });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not start Stripe onboarding.";
    return jsonError(message, 500);
  }
}

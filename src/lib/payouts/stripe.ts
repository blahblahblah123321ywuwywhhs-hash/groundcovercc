import Stripe from "stripe";
import { getPayoutSettings, saveStripeAccountId } from "@/lib/payouts/settings";

function getAppUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.AUTH_URL?.trim() ||
    "http://localhost:3000"
  );
}

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

export function getStripeClient(): Stripe | null {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) return null;
  return new Stripe(secretKey);
}

export interface StripePayoutStatus {
  configured: boolean;
  accountId: string | null;
  onboardingComplete: boolean;
  payoutsEnabled: boolean;
  chargesEnabled: boolean;
  bankLast4: string | null;
  bankName: string | null;
  dashboardUrl: string | null;
}

export async function getStripePayoutStatus(): Promise<StripePayoutStatus> {
  const configured = isStripeConfigured();
  const settings = await getPayoutSettings();
  const accountId = settings.stripeAccountId ?? null;

  if (!configured || !accountId) {
    return {
      configured,
      accountId,
      onboardingComplete: false,
      payoutsEnabled: false,
      chargesEnabled: false,
      bankLast4: null,
      bankName: null,
      dashboardUrl: null,
    };
  }

  const stripe = getStripeClient();
  if (!stripe) {
    return {
      configured: false,
      accountId,
      onboardingComplete: false,
      payoutsEnabled: false,
      chargesEnabled: false,
      bankLast4: null,
      bankName: null,
      dashboardUrl: null,
    };
  }

  try {
    const account = await stripe.accounts.retrieve(accountId);
    const externalAccounts = account.external_accounts?.data ?? [];
    const bankAccount = externalAccounts.find((item) => item.object === "bank_account") as
      | Stripe.BankAccount
      | undefined;

    let dashboardUrl: string | null = null;
    if (account.details_submitted) {
      const loginLink = await stripe.accounts.createLoginLink(accountId);
      dashboardUrl = loginLink.url;
    }

    return {
      configured: true,
      accountId,
      onboardingComplete: Boolean(account.details_submitted),
      payoutsEnabled: Boolean(account.payouts_enabled),
      chargesEnabled: Boolean(account.charges_enabled),
      bankLast4: bankAccount?.last4 ?? null,
      bankName: bankAccount?.bank_name ?? null,
      dashboardUrl,
    };
  } catch {
    return {
      configured: true,
      accountId,
      onboardingComplete: false,
      payoutsEnabled: false,
      chargesEnabled: false,
      bankLast4: null,
      bankName: null,
      dashboardUrl: null,
    };
  }
}

export async function createStripeConnectOnboardingUrl(
  adminEmail: string,
): Promise<{ url: string; accountId: string }> {
  const stripe = getStripeClient();
  if (!stripe) {
    throw new Error("Stripe is not configured. Add STRIPE_SECRET_KEY to your environment.");
  }

  const settings = await getPayoutSettings();
  let accountId = settings.stripeAccountId;

  if (!accountId) {
    const account = await stripe.accounts.create({
      type: "express",
      email: adminEmail,
      capabilities: {
        transfers: { requested: true },
      },
      business_type: "individual",
      metadata: {
        platform: "groundcover",
      },
    });
    accountId = account.id;
    await saveStripeAccountId(accountId, adminEmail);
  }

  const appUrl = getAppUrl();
  const accountLink = await stripe.accountLinks.create({
    account: accountId,
    refresh_url: `${appUrl}/admin/payouts?stripe=refresh`,
    return_url: `${appUrl}/admin/payouts?stripe=return`,
    type: "account_onboarding",
  });

  return { url: accountLink.url, accountId };
}

export async function createStripeDashboardUrl(): Promise<string> {
  const stripe = getStripeClient();
  if (!stripe) {
    throw new Error("Stripe is not configured.");
  }

  const settings = await getPayoutSettings();
  if (!settings.stripeAccountId) {
    throw new Error("No Stripe account connected yet.");
  }

  const loginLink = await stripe.accounts.createLoginLink(settings.stripeAccountId);
  return loginLink.url;
}

import type { Provider } from "next-auth/providers";
import Apple from "next-auth/providers/apple";
import Facebook from "next-auth/providers/facebook";
import Google from "next-auth/providers/google";

export type OAuthProviderId = "google" | "apple" | "facebook";

export const OAUTH_PROVIDER_LABELS: Record<OAuthProviderId, string> = {
  google: "Google",
  apple: "Apple",
  facebook: "Facebook",
};

function hasCredentials(id?: string | null, secret?: string | null): boolean {
  return Boolean(id?.trim() && secret?.trim());
}

export function getEnabledOAuthProviders(): OAuthProviderId[] {
  const enabled: OAuthProviderId[] = [];

  if (hasCredentials(process.env.AUTH_GOOGLE_ID, process.env.AUTH_GOOGLE_SECRET)) {
    enabled.push("google");
  }
  if (hasCredentials(process.env.AUTH_APPLE_ID, process.env.AUTH_APPLE_SECRET)) {
    enabled.push("apple");
  }
  if (hasCredentials(process.env.AUTH_FACEBOOK_ID, process.env.AUTH_FACEBOOK_SECRET)) {
    enabled.push("facebook");
  }

  return enabled;
}

export function buildOAuthProviders(): Provider[] {
  const providers: Provider[] = [];

  const googleId = process.env.AUTH_GOOGLE_ID?.trim();
  const googleSecret = process.env.AUTH_GOOGLE_SECRET?.trim();
  if (googleId && googleSecret) {
    providers.push(
      Google({
        clientId: googleId,
        clientSecret: googleSecret,
        authorization: {
          params: {
            prompt: "select_account",
            scope: "openid email profile",
          },
        },
      }),
    );
  }

  const appleId = process.env.AUTH_APPLE_ID?.trim();
  const appleSecret = process.env.AUTH_APPLE_SECRET?.trim();
  if (appleId && appleSecret) {
    providers.push(
      Apple({
        clientId: appleId,
        clientSecret: appleSecret,
      }),
    );
  }

  const facebookId = process.env.AUTH_FACEBOOK_ID?.trim();
  const facebookSecret = process.env.AUTH_FACEBOOK_SECRET?.trim();
  if (facebookId && facebookSecret) {
    providers.push(
      Facebook({
        clientId: facebookId,
        clientSecret: facebookSecret,
        authorization: {
          params: {
            scope: "email public_profile",
          },
        },
      }),
    );
  }

  return providers;
}

import type { NextAuthConfig } from "next-auth";
import { buildOAuthProviders } from "@/lib/auth/oauth-providers";
import { isUserMode } from "@/lib/auth/types";
import { isAdminEmail, canAccessRapDev } from "@/lib/users/admin";
import { getSessionEmail } from "@/lib/users/session-email";
import type { CreatorRole, RapDevStatus } from "@/lib/users/types";

function getAuthSecret(): string | undefined {
  const secret =
    process.env.AUTH_SECRET?.trim() || process.env.NEXTAUTH_SECRET?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV !== "production") {
    return "dev-only-insecure-secret-change-me";
  }
  return undefined;
}

export const authConfig = {
  providers: buildOAuthProviders(),
  secret: getAuthSecret(),
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 8,
    updateAge: 60 * 15,
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  trustHost: true,
  callbacks: {
    session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.id ?? token.sub ?? "");
        session.user.mode = isUserMode(token.mode) ? token.mode : null;

        const email = getSessionEmail(session, token.email);
        if (email) {
          session.user.email = email;
        }

        session.user.isAdmin = isAdminEmail(email) || Boolean(token.isAdmin);
        session.user.rapDevApproved = canAccessRapDev(
          email,
          token.rapDevStatus as string | undefined,
        );
        session.user.rapDevStatus =
          (token.rapDevStatus as RapDevStatus | undefined) ?? "none";
        session.user.creatorRole =
          (token.creatorRole as CreatorRole | undefined) ?? null;
        session.user.username =
          (typeof token.username === "string" ? token.username : null) ?? null;
        if (typeof token.name === "string") session.user.name = token.name;
        if (typeof token.picture === "string") session.user.image = token.picture;
      }
      return session;
    },
  },
  cookies: {
    sessionToken: {
      name:
        process.env.NODE_ENV === "production"
          ? "__Secure-authjs.session-token"
          : "authjs.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
} satisfies NextAuthConfig;

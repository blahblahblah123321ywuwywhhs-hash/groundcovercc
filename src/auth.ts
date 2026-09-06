import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { headers } from "next/headers";
import { authConfig } from "@/auth.config";
import { normalizeEmail } from "@/lib/auth/email-normalize";
import { verifyPassword } from "@/lib/auth/password";
import { isUserMode } from "@/lib/auth/types";
import { isAdminEmail, canAccessRapDev } from "@/lib/users/admin";
import {
  checkAuthRateLimit,
  clearAuthRateLimit,
  getClientIp,
} from "@/lib/security/auth-rate-limit";
import {
  getUserByEmail,
  getUserById,
  updateUser,
  upsertOAuthUser,
} from "@/lib/users/registry";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    ...authConfig.providers,
    Credentials({
      id: "credentials",
      name: "Email",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = normalizeEmail(String(credentials?.email ?? ""));
        const password = String(credentials?.password ?? "");

        if (!email || !password) return null;

        const headerList = await headers();
        const ip = getClientIp(headerList);
        const limited = checkAuthRateLimit({ action: "login", ip, email });
        if (!limited.allowed) return null;

        const user = await getUserByEmail(email);
        if (!user?.passwordHash) return null;

        const valid = await verifyPassword(password, user.passwordHash);
        if (!valid) return null;

        clearAuthRateLimit({ action: "login", ip, email });

        return {
          id: user.id,
          email: user.email,
          name: user.username ?? user.name ?? user.email.split("@")[0],
          image: user.image,
        };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger, session }) {
      if (user?.id && user.email) {
        token.id = user.id;
        token.email = user.email;
        try {
          const record = await upsertOAuthUser({
            id: user.id,
            email: user.email,
            name: user.name,
            image: user.image,
          });
          token.rapDevApproved = canAccessRapDev(user.email, record.rapDevStatus);
          token.rapDevStatus = record.rapDevStatus;
          token.creatorRole = record.creatorRole ?? undefined;
        } catch (error) {
          console.error("[auth] user registry upsert failed:", error);
          token.rapDevApproved = canAccessRapDev(user.email, token.rapDevStatus as string | undefined);
        }
        token.isAdmin = isAdminEmail(user.email);
      }

      if (token.id) {
        try {
          const record = await getUserById(String(token.id));
          if (record) {
            const email = record.email ?? (typeof token.email === "string" ? token.email : undefined);
            token.rapDevApproved = canAccessRapDev(email, record.rapDevStatus);
            token.rapDevStatus = record.rapDevStatus;
            token.creatorRole = record.creatorRole ?? undefined;
            token.username = record.username ?? undefined;
            token.name = record.username ?? record.name ?? token.name;
            token.picture = record.image ?? token.picture;
            if (record.email) {
              token.email = record.email;
              token.isAdmin = isAdminEmail(record.email);
            }
          } else if (typeof token.email === "string") {
            token.isAdmin = isAdminEmail(token.email);
            token.rapDevApproved = canAccessRapDev(token.email, token.rapDevStatus as string | undefined);
          }
        } catch (error) {
          console.error("[auth] user registry read failed:", error);
        }
      }

      if (typeof token.email === "string") {
        token.isAdmin = isAdminEmail(token.email);
        token.rapDevApproved = canAccessRapDev(
          token.email,
          token.rapDevStatus as string | undefined,
        );
      }

      if (trigger === "update" && session) {
        if ("profile" in session && session.profile && typeof session.profile === "object") {
          const profile = session.profile as {
            username?: string | null;
            name?: string | null;
            image?: string | null;
          };
          const record = await getUserById(String(token.id));
          if (record) {
            const updated = await updateUser(record.id, {
              username: profile.username ?? record.username,
              name: profile.name ?? record.name,
              image: profile.image ?? record.image,
            });
            if (updated) {
              token.username = updated.username ?? undefined;
              token.name = updated.username ?? updated.name ?? token.name;
              token.picture = updated.image ?? token.picture;
            }
          }
        }

        if ("mode" in session) {
        const requestedMode = (session as { mode?: unknown }).mode;

        if (requestedMode === "dev") {
          const record = await getUserById(String(token.id));
          const email =
            (typeof token.email === "string" ? token.email : undefined) ?? record?.email;
          if (!canAccessRapDev(email, record?.rapDevStatus)) {
            token.mode = "user";
            return token;
          }
          token.mode = "dev";
          return token;
        }

        if (isUserMode(requestedMode)) {
          token.mode = requestedMode;
        }
        }
      }

      return token;
    },
  },
});

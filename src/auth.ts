import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";
import { isUserMode } from "@/lib/auth/types";
import { isAdminEmail, canAccessRapDev } from "@/lib/users/admin";
import {
  getUserById,
  updateUser,
  upsertOAuthUser,
} from "@/lib/users/registry";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger, session }) {
      if (user?.id && user.email) {
        token.id = user.id;
        token.email = user.email;
        const record = await upsertOAuthUser({
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
        });
        token.rapDevApproved = canAccessRapDev(user.email, record.rapDevStatus);
        token.rapDevStatus = record.rapDevStatus;
        token.isAdmin = isAdminEmail(user.email);
      }

      if (token.id) {
        const record = await getUserById(String(token.id));
        if (record) {
          const email = record.email ?? (typeof token.email === "string" ? token.email : undefined);
          token.rapDevApproved = canAccessRapDev(email, record.rapDevStatus);
          token.rapDevStatus = record.rapDevStatus;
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

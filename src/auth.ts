import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";
import { isUserMode } from "@/lib/auth/types";
import { isAdminEmail, canAccessRapDev } from "@/lib/users/admin";
import {
  getUserById,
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

      if (trigger === "update" && session && "mode" in session) {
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

      return token;
    },
  },
});

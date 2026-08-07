import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";
import { isUserMode } from "@/lib/auth/types";
import { isAdminEmail } from "@/lib/users/admin";
import {
  getUserById,
  isRapDevApproved,
  upsertOAuthUser,
} from "@/lib/users/registry";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger, session }) {
      if (user?.id && user.email) {
        token.id = user.id;
        const record = await upsertOAuthUser({
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
        });
        token.rapDevApproved = isRapDevApproved(record);
        token.rapDevStatus = record.rapDevStatus;
        token.isAdmin = isAdminEmail(user.email);
      }

      if (token.id) {
        const record = await getUserById(String(token.id));
        if (record) {
          token.rapDevApproved = isRapDevApproved(record);
          token.rapDevStatus = record.rapDevStatus;
          if (record.email) {
            token.isAdmin = isAdminEmail(record.email);
          }
        }
      }

      if (trigger === "update" && session && "mode" in session) {
        const requestedMode = (session as { mode?: unknown }).mode;

        if (requestedMode === "dev") {
          const record = await getUserById(String(token.id));
          if (!isRapDevApproved(record)) {
            token.mode = "user";
            return token;
          }
        }

        if (isUserMode(requestedMode)) {
          token.mode = requestedMode;
        }
      }

      return token;
    },
  },
});

import type { UserMode } from "@/lib/auth/types";
import type { CreatorRole, RapDevStatus } from "@/lib/users/types";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      mode?: UserMode | null;
      username?: string | null;
      isAdmin?: boolean;
      rapDevApproved?: boolean;
      rapDevStatus?: RapDevStatus;
      creatorRole?: CreatorRole | null;
    };
  }

  interface User {
    mode?: UserMode | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    email?: string;
    name?: string | null;
    picture?: string | null;
    username?: string | null;
    mode?: UserMode | null;
    isAdmin?: boolean;
    rapDevApproved?: boolean;
    rapDevStatus?: RapDevStatus;
    creatorRole?: CreatorRole;
  }
}

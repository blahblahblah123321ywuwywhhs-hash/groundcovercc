import type { UserMode } from "@/lib/auth/types";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      mode?: UserMode | null;
    };
  }

  interface User {
    mode?: UserMode | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    mode?: UserMode | null;
  }
}

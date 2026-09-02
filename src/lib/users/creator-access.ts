import type { PlatformUser } from "@/lib/users/types";

export function canUploadBeatDrops(
  user: Pick<PlatformUser, "rapDevStatus" | "creatorRole"> | null | undefined,
  isAdmin = false,
): boolean {
  if (isAdmin) return true;
  return user?.rapDevStatus === "approved" && user.creatorRole === "producer";
}

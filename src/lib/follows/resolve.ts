import type { FollowAccountSummary } from "@/lib/follows/types";
import { canAccessRapDev } from "@/lib/users/admin";
import { getUserById } from "@/lib/users/registry";

export async function resolveFollowAccountSummary(
  userId: string,
  followedAt: number,
): Promise<FollowAccountSummary | null> {
  const user = await getUserById(userId);
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    image: user.image,
    isRapDev: canAccessRapDev(user.email, user.rapDevStatus),
    followedAt,
  };
}

export async function resolveFollowAccountSummaries(
  entries: { userId: string; followedAt: number }[],
): Promise<FollowAccountSummary[]> {
  const resolved = await Promise.all(
    entries.map((entry) => resolveFollowAccountSummary(entry.userId, entry.followedAt)),
  );
  return resolved.filter((item): item is FollowAccountSummary => item != null);
}

import { getBadgeDefinition } from "@/lib/badges/catalog";
import type { UserBadge } from "@/lib/badges/types";
import { getUserById, updateUser } from "@/lib/users/registry";

function hasBadge(badges: UserBadge[] | undefined, badgeId: string, mint?: string): boolean {
  return (badges ?? []).some(
    (badge) => badge.badgeId === badgeId && (mint ? badge.mint === mint : true),
  );
}

export async function awardBadge(
  userId: string,
  badge: Omit<UserBadge, "awardedAt">,
): Promise<UserBadge | null> {
  if (!getBadgeDefinition(badge.badgeId)) return null;

  const user = await getUserById(userId);
  if (!user) return null;

  if (hasBadge(user.badges, badge.badgeId, badge.mint)) return null;

  const awarded: UserBadge = { ...badge, awardedAt: Date.now() };
  await updateUser(userId, {
    badges: [...(user.badges ?? []), awarded],
  });

  return awarded;
}

export async function awardBadges(
  userId: string,
  badges: Omit<UserBadge, "awardedAt">[],
): Promise<UserBadge[]> {
  const awarded: UserBadge[] = [];
  for (const badge of badges) {
    const result = await awardBadge(userId, badge);
    if (result) awarded.push(result);
  }
  return awarded;
}

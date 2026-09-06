import { listAnnouncements } from "@/lib/announcements/store";
import { getFollowerCount, getFollowingCount } from "@/lib/follows/store";
import type { PublicArtistProfile } from "@/lib/follows/types";
import { getLaunchesByOwner } from "@/lib/launch/registry";
import { resolvePublicSpotifyUrl } from "@/lib/profile/social-links";
import { canAccessRapDev } from "@/lib/users/admin";
import { getUserById, getUserByUsername } from "@/lib/users/registry";
import type { PlatformUser } from "@/lib/users/types";

export function serializePublicArtist(
  user: PlatformUser,
  followerCount: number,
  upcomingPremieres: number,
  followingCount?: number,
): PublicArtistProfile {
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    image: user.image,
    bio: user.bio ?? null,
    banner: user.banner ?? null,
    spotifyArtistName: user.spotifyArtistName ?? null,
    spotifyMonthlyListeners: user.spotifyMonthlyListeners ?? null,
    twitter: user.twitter ?? null,
    instagram: user.instagram ?? null,
    soundcloud: user.soundcloud ?? null,
    spotify: resolvePublicSpotifyUrl(user),
    followerCount,
    followingCount,
    isRapDev: canAccessRapDev(user.email, user.rapDevStatus),
    upcomingPremieres,
    badges: user.badges ?? [],
  };
}

export async function getPublicArtistByUsername(
  username: string,
): Promise<PublicArtistProfile | null> {
  const user = await getUserByUsername(username);
  if (!user) return null;

  const [followerCount, followingCount, launches] = await Promise.all([
    getFollowerCount(user.id),
    getFollowingCount(user.id),
    getLaunchesByOwner(user.id),
  ]);

  const now = Date.now();
  const upcomingPremieres = launches.filter(
    (launch) => launch.premiereEnabled && launch.premiereAt && launch.premiereAt > now,
  ).length;

  return serializePublicArtist(user, followerCount, upcomingPremieres, followingCount);
}

export async function getPublicArtistById(userId: string): Promise<PublicArtistProfile | null> {
  const user = await getUserById(userId);
  if (!user) return null;

  const [followerCount, followingCount, launches] = await Promise.all([
    getFollowerCount(user.id),
    getFollowingCount(user.id),
    getLaunchesByOwner(user.id),
  ]);

  const now = Date.now();
  const upcomingPremieres = launches.filter(
    (launch) => launch.premiereEnabled && launch.premiereAt && launch.premiereAt > now,
  ).length;

  return serializePublicArtist(user, followerCount, upcomingPremieres, followingCount);
}

export async function getRecentAnnouncementsForArtist(userId: string, limit = 5) {
  const announcements = await listAnnouncements();
  return announcements.filter((item) => item.authorUserId === userId).slice(0, limit);
}

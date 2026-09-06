import { NextResponse } from "next/server";
import { listRecentFollowersForArtist } from "@/lib/follows/store";
import type { FollowerNotification } from "@/lib/follows/types";
import { canAccessRapDev } from "@/lib/users/admin";
import { getUserById } from "@/lib/users/registry";
import { requireAuth } from "@/lib/security/api-guard";

const LOOKBACK_MS = 30 * 24 * 60 * 60 * 1000;

export async function GET() {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const artist = await getUserById(authResult.session.userId);
  if (!artist || !canAccessRapDev(artist.email, artist.rapDevStatus)) {
    return NextResponse.json({ notifications: [] });
  }

  const sinceMs = Date.now() - LOOKBACK_MS;
  const recent = await listRecentFollowersForArtist(artist.id, sinceMs, 30);

  const notifications: FollowerNotification[] = [];
  for (const entry of recent) {
    const follower = await getUserById(entry.followerUserId);
    if (!follower) continue;
    notifications.push({
      id: `${entry.followerUserId}:${entry.createdAt}`,
      followerUserId: entry.followerUserId,
      followerUsername: follower.username,
      followerName: follower.name,
      followerImage: follower.image,
      createdAt: entry.createdAt,
    });
  }

  return NextResponse.json({ notifications });
}

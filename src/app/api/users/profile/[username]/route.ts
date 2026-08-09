import { NextRequest, NextResponse } from "next/server";
import {
  getPublicArtistByUsername,
  getRecentAnnouncementsForArtist,
} from "@/lib/profile/public";
import { isFollowingArtist } from "@/lib/follows/store";
import { auth } from "@/auth";
import { jsonError, rateLimit } from "@/lib/security/api-guard";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ username: string }> },
) {
  const limited = rateLimit(_request, undefined, 120);
  if (limited) return limited;

  const { username } = await context.params;
  const profile = await getPublicArtistByUsername(username);
  if (!profile) return jsonError("Profile not found.", 404);

  const [announcements, session] = await Promise.all([
    getRecentAnnouncementsForArtist(profile.id, 8),
    auth(),
  ]);

  const isFollowing =
    session?.user?.id != null
      ? await isFollowingArtist(session.user.id, profile.id)
      : false;

  return NextResponse.json({
    profile,
    announcements,
    isFollowing,
    isSelf: session?.user?.id === profile.id,
  });
}

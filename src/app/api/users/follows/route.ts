import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  followArtist,
  getFollowerCount,
  getFollowingArtistIds,
  getFollowingCount,
  syncFollows,
  unfollowArtist,
} from "@/lib/follows/store";
import { canAccessRapDev } from "@/lib/users/admin";
import { getUserById } from "@/lib/users/registry";
import { jsonError, rateLimit, readJsonBody, requireAuth } from "@/lib/security/api-guard";

const followSchema = z.object({
  artistUserId: z.string().trim().min(1),
});

const syncSchema = z.object({
  artistUserIds: z.array(z.string().trim().min(1)).max(100),
});

async function assertFollowableArtist(artistUserId: string) {
  const artist = await getUserById(artistUserId);
  if (!artist) return { ok: false as const, response: jsonError("Artist not found.", 404) };
  if (!canAccessRapDev(artist.email, artist.rapDevStatus)) {
    return { ok: false as const, response: jsonError("This account cannot be followed yet.", 400) };
  }
  return { ok: true as const, artist };
}

export async function GET() {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const following = await getFollowingArtistIds(authResult.session.userId);
  const followingCount = await getFollowingCount(authResult.session.userId);
  return NextResponse.json({ following, followingCount });
}

export async function POST(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 40);
  if (limited) return limited;

  const bodyResult = await readJsonBody<unknown>(request);
  if (!bodyResult.ok) return bodyResult.response;

  const syncParsed = syncSchema.safeParse(bodyResult.data);
  if (syncParsed.success) {
    const following = await syncFollows(
      authResult.session.userId,
      syncParsed.data.artistUserIds,
    );
    return NextResponse.json({ following });
  }

  const parsed = followSchema.safeParse(bodyResult.data);
  if (!parsed.success) return jsonError("Invalid follow request.");

  const { artistUserId } = parsed.data;
  if (artistUserId === authResult.session.userId) {
    return jsonError("You cannot follow yourself.");
  }

  const target = await assertFollowableArtist(artistUserId);
  if (!target.ok) return target.response;

  await followArtist(authResult.session.userId, artistUserId);
  const followerCount = await getFollowerCount(artistUserId);

  return NextResponse.json({
    following: true,
    followerCount,
    followingIds: await getFollowingArtistIds(authResult.session.userId),
  });
}

export async function DELETE(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 40);
  if (limited) return limited;

  const artistUserId = request.nextUrl.searchParams.get("artistUserId")?.trim();
  if (!artistUserId) return jsonError("Missing artistUserId.");

  await unfollowArtist(authResult.session.userId, artistUserId);
  const followerCount = await getFollowerCount(artistUserId);

  return NextResponse.json({
    following: false,
    followerCount,
    followingIds: await getFollowingArtistIds(authResult.session.userId),
  });
}

import { NextRequest, NextResponse } from "next/server";
import { getFollowerCount, listFollowersForArtist } from "@/lib/follows/store";
import { resolveFollowAccountSummaries } from "@/lib/follows/resolve";
import { auth } from "@/auth";
import { jsonError, rateLimit } from "@/lib/security/api-guard";

export async function GET(request: NextRequest) {
  const limited = rateLimit(request, undefined, 120);
  if (limited) return limited;

  const artistUserId = request.nextUrl.searchParams.get("artistUserId")?.trim();
  if (!artistUserId) return jsonError("Missing artistUserId.");

  const session = await auth();
  const isSelf = session?.user?.id === artistUserId;
  const limit = isSelf ? 50 : 12;

  const [followerCount, followers] = await Promise.all([
    getFollowerCount(artistUserId),
    listFollowersForArtist(artistUserId, limit),
  ]);

  const accounts = await resolveFollowAccountSummaries(
    followers.map((entry) => ({
      userId: entry.followerUserId,
      followedAt: entry.createdAt,
    })),
  );

  return NextResponse.json({
    followerCount,
    followers: accounts,
    isSelf,
  });
}

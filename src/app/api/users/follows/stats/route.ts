import { NextRequest, NextResponse } from "next/server";
import { getFollowerCount, isFollowingArtist } from "@/lib/follows/store";
import { auth } from "@/auth";
import { jsonError, rateLimit } from "@/lib/security/api-guard";

export async function GET(request: NextRequest) {
  const limited = rateLimit(request, undefined, 120);
  if (limited) return limited;

  const artistUserId = request.nextUrl.searchParams.get("artistUserId")?.trim();
  if (!artistUserId) return jsonError("Missing artistUserId.");

  const followerCount = await getFollowerCount(artistUserId);
  const session = await auth();
  const following =
    session?.user?.id != null
      ? await isFollowingArtist(session.user.id, artistUserId)
      : false;

  return NextResponse.json({ followerCount, following });
}

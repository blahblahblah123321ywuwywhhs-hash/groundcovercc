import { NextResponse } from "next/server";
import { listFollowingForUser } from "@/lib/follows/store";
import { resolveFollowAccountSummaries } from "@/lib/follows/resolve";
import { jsonError, requireAuth } from "@/lib/security/api-guard";

export async function GET() {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const follows = await listFollowingForUser(authResult.session.userId);
  const accounts = await resolveFollowAccountSummaries(
    follows.map((entry) => ({
      userId: entry.artistUserId,
      followedAt: entry.createdAt,
    })),
  );

  return NextResponse.json({
    following: accounts,
    followingCount: accounts.length,
  });
}

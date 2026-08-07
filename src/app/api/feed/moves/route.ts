import { NextResponse } from "next/server";
import { fetchBigMoveFeed } from "@/lib/demo/feed-moves";
import { rateLimit, requireAuth } from "@/lib/security/api-guard";

export async function GET(request: Request) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request as never, authResult.session.userId, 60);
  if (limited) return limited;

  const moves = await fetchBigMoveFeed();
  return NextResponse.json({ moves });
}

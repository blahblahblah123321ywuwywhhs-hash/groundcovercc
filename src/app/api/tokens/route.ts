import { NextRequest, NextResponse } from "next/server";
import { searchTokens } from "@/lib/gecko";
import { fetchVerifiedTokenFeed } from "@/lib/token/analytics";
import { jsonError, rateLimit, requireAuth } from "@/lib/security/api-guard";
import { searchQuerySchema } from "@/lib/security/validation";

export async function GET(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId);
  if (limited) return limited;

  const queryRaw = request.nextUrl.searchParams.get("q");

  try {
    if (queryRaw) {
      const queryResult = searchQuerySchema.safeParse(queryRaw);
      if (!queryResult.success) {
        return jsonError("Invalid search query");
      }

      const tokens = await searchTokens(queryResult.data);
      return NextResponse.json({ tokens });
    }

    const tokens = await fetchVerifiedTokenFeed();
    return NextResponse.json({ tokens });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch tokens";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

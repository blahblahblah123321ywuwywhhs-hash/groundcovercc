import { NextRequest, NextResponse } from "next/server";
import { fetchTokenFeed, searchTokens } from "@/lib/gecko";
import { sortTokens, type SearchSort, type SearchTab } from "@/lib/search/presets";
import { fetchVerifiedTokenFeed } from "@/lib/token/analytics";
import type { FeedTab } from "@/lib/types";
import { jsonError, rateLimit, requireAuth } from "@/lib/security/api-guard";
import { searchQuerySchema } from "@/lib/security/validation";

function parseTab(value: string | null): SearchTab {
  if (value === "trending" || value === "new") return value;
  return "verified";
}

function parseSort(value: string | null): SearchSort {
  if (value === "volume" || value === "change" || value === "age") return value;
  return "mc";
}

export async function GET(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId);
  if (limited) return limited;

  const queryRaw = request.nextUrl.searchParams.get("q");
  const tab = parseTab(request.nextUrl.searchParams.get("tab"));
  const sort = parseSort(request.nextUrl.searchParams.get("sort"));

  try {
    if (queryRaw) {
      const queryResult = searchQuerySchema.safeParse(queryRaw);
      if (!queryResult.success) {
        return jsonError("Invalid search query");
      }

      const tokens = sortTokens(await searchTokens(queryResult.data), sort);
      return NextResponse.json({ tokens, tab, sort });
    }

    let tokens =
      tab === "verified"
        ? await fetchVerifiedTokenFeed()
        : await fetchTokenFeed(tab as FeedTab);

    tokens = sortTokens(tokens, sort);
    return NextResponse.json({ tokens, tab, sort });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch tokens";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

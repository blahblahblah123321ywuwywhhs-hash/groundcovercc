import { NextRequest, NextResponse } from "next/server";
import { searchPeopleCatalog } from "@/lib/people/catalog";
import { requirePeoplePreviewAccess } from "@/lib/people/access";
import type { PersonKind } from "@/lib/people/types";

export async function GET(request: NextRequest) {
  const denied = await requirePeoplePreviewAccess();
  if (denied) return denied;

  const query = request.nextUrl.searchParams.get("q") ?? "";
  const kind = request.nextUrl.searchParams.get("kind") as PersonKind | null;
  const people = searchPeopleCatalog(query, kind ?? undefined);

  return NextResponse.json({ people });
}

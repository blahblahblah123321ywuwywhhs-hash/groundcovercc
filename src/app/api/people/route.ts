import { NextRequest, NextResponse } from "next/server";
import { listPeopleCatalog } from "@/lib/people/catalog";
import { requirePeoplePreviewAccess } from "@/lib/people/access";
import type { PersonKind } from "@/lib/people/types";

export async function GET(request: NextRequest) {
  const denied = await requirePeoplePreviewAccess();
  if (denied) return denied;

  const kind = request.nextUrl.searchParams.get("kind") as PersonKind | null;
  const people = listPeopleCatalog(kind ?? undefined);

  return NextResponse.json({ people });
}

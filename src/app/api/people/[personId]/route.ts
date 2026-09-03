import { NextResponse } from "next/server";
import { getPersonById } from "@/lib/people/catalog";
import { requirePeoplePreviewAccess } from "@/lib/people/access";

interface RouteContext {
  params: Promise<{ personId: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const denied = await requirePeoplePreviewAccess();
  if (denied) return denied;

  const { personId } = await context.params;
  const person = getPersonById(personId);
  if (!person) {
    return NextResponse.json({ error: "Person not found." }, { status: 404 });
  }

  return NextResponse.json({ person });
}

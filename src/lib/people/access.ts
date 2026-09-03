import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getPeoplePreviewPassword,
  isValidPeoplePreviewCookie,
  PEOPLE_PREVIEW_COOKIE,
} from "@/lib/security/people-preview-access";

export async function hasPeoplePreviewAccess(): Promise<boolean> {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(PEOPLE_PREVIEW_COOKIE)?.value;
  return isValidPeoplePreviewCookie(cookie, getPeoplePreviewPassword());
}

export async function requirePeoplePreviewAccess(): Promise<NextResponse | null> {
  if (await hasPeoplePreviewAccess()) return null;
  return NextResponse.json({ error: "People preview is locked." }, { status: 403 });
}

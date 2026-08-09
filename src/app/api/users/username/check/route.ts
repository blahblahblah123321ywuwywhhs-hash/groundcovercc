import { NextRequest, NextResponse } from "next/server";
import { checkUsernameClaim, normalizeUsername } from "@/lib/profile/username";
import { getUserByUsername } from "@/lib/users/registry";
import { jsonError, rateLimit, requireAuth } from "@/lib/security/api-guard";

export async function GET(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 60);
  if (limited) return limited;

  const raw = request.nextUrl.searchParams.get("username")?.trim() ?? "";
  const owner = raw ? await getUserByUsername(raw) : null;
  const result = checkUsernameClaim({
    username: raw,
    currentUserId: authResult.session.userId,
    ownerUserId: owner?.id ?? null,
  });

  return NextResponse.json({
    username: normalizeUsername(raw),
    status: result.status,
    message: result.message,
  });
}

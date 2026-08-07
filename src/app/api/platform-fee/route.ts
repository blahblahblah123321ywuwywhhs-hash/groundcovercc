import { NextResponse } from "next/server";
import { getPublicPlatformFeeInfo } from "@/lib/platform-fee";
import { requireAuth } from "@/lib/security/api-guard";

export async function GET() {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  return NextResponse.json(getPublicPlatformFeeInfo());
}

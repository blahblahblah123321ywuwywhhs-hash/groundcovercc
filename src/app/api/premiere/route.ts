import { NextResponse } from "next/server";
import { fetchPremiereLaunches, fetchRapDevProfiles } from "@/lib/demo/premiere";
import { rateLimit, requireAuth } from "@/lib/security/api-guard";

export async function GET(request: Request) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request as never, authResult.session.userId, 60);
  if (limited) return limited;

  const [premieres, rapDevs] = await Promise.all([
    fetchPremiereLaunches(),
    fetchRapDevProfiles(),
  ]);

  return NextResponse.json({ premieres, rapDevs });
}

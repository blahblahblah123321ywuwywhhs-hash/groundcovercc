import { NextRequest, NextResponse } from "next/server";
import { getDepositById } from "@/lib/deposits/store";
import { toDepositPublicView } from "@/lib/deposits/serialize";
import { jsonError, requireAuth } from "@/lib/security/api-guard";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  const deposit = await getDepositById(id);
  if (!deposit) return jsonError("Deposit not found.", 404);
  if (deposit.userId !== authResult.session.userId) {
    return jsonError("Forbidden.", 403);
  }

  return NextResponse.json({ deposit: toDepositPublicView(deposit) });
}

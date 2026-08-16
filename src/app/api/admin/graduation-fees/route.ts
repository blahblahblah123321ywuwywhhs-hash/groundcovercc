import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  listUnpaidAccrualSummaries,
  listUnpaidAccruals,
  markAccrualsPaidOut,
} from "@/lib/launch/graduation-fee-ledger";
import { jsonError, rateLimit, readJsonBody, requireAdmin } from "@/lib/security/api-guard";
import { solanaAddressSchema } from "@/lib/security/validation";

export async function GET(request: NextRequest) {
  const authResult = await requireAdmin();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 30);
  if (limited) return limited;

  const detail = request.nextUrl.searchParams.get("detail") === "1";
  if (detail) {
    const accruals = await listUnpaidAccruals();
    return NextResponse.json({ accruals });
  }

  const summaries = await listUnpaidAccrualSummaries();
  return NextResponse.json({ summaries });
}

const payBodySchema = z.object({
  artistWallet: solanaAddressSchema,
  payoutRef: z.string().trim().max(128).optional(),
});

export async function POST(request: NextRequest) {
  const authResult = await requireAdmin();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 10);
  if (limited) return limited;

  const bodyResult = await readJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = payBodySchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError("Invalid payout payload.");
  }

  const count = await markAccrualsPaidOut({
    artistWallet: parsed.data.artistWallet,
    payoutRef: parsed.data.payoutRef,
  });

  return NextResponse.json({ ok: true, markedPaid: count });
}

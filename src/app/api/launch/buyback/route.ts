import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { listBuybacksForMint, recordBuybackPlan } from "@/lib/launch/buyback-store";
import { getLaunchByMint } from "@/lib/launch/registry";
import { jsonError, rateLimit, readJsonBody, requireDevMode } from "@/lib/security/api-guard";
import { solanaAddressSchema } from "@/lib/security/validation";

export async function GET(request: NextRequest) {
  const authResult = await requireDevMode();
  if (!authResult.ok) return authResult.response;

  const mint = request.nextUrl.searchParams.get("mint");
  const parsedMint = solanaAddressSchema.safeParse(mint);
  if (!parsedMint.success) return jsonError("Missing mint.");

  const launch = await getLaunchByMint(parsedMint.data);
  if (!launch || launch.ownerUserId !== authResult.session.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const records = await listBuybacksForMint(parsedMint.data);
  return NextResponse.json({ records, unlocked: Boolean(launch.buybackTreasuryUnlockedAt) });
}

const bodySchema = z.object({
  mint: solanaAddressSchema,
  artistWallet: solanaAddressSchema,
  solAmount: z.number().positive().max(10_000),
  note: z.string().trim().max(200).optional(),
});

export async function POST(request: NextRequest) {
  const authResult = await requireDevMode();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 10);
  if (limited) return limited;

  const bodyResult = await readJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = bodySchema.safeParse(bodyResult.data);
  if (!parsed.success) return jsonError("Invalid buyback payload.");

  const launch = await getLaunchByMint(parsed.data.mint);
  if (!launch || launch.ownerUserId !== authResult.session.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!launch.buybackTreasuryUnlockedAt) {
    return jsonError("Treasury buyback unlocks after DrakeCoin graduation.", 409);
  }

  const record = await recordBuybackPlan({
    mint: parsed.data.mint,
    artistUserId: authResult.session.userId,
    artistWallet: parsed.data.artistWallet,
    solAmount: parsed.data.solAmount,
    note: parsed.data.note,
  });

  return NextResponse.json({ record });
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  beginGenesisSunset,
  retireLaunch,
} from "@/lib/launch/lifecycle-actions";
import { canRetireLaunch, canStartEraIiSunset } from "@/lib/launch/lifecycle";
import { getLaunchByMint } from "@/lib/launch/registry";
import { jsonError, rateLimit, readJsonBody, requireDevMode } from "@/lib/security/api-guard";
import { solanaAddressSchema } from "@/lib/security/validation";

const bodySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("retire"),
    mint: solanaAddressSchema,
  }),
  z.object({
    action: z.literal("start_era_ii"),
    mint: solanaAddressSchema,
    successorMint: solanaAddressSchema.optional(),
  }),
]);

export async function POST(request: NextRequest) {
  const authResult = await requireDevMode();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 10);
  if (limited) return limited;

  const bodyResult = await readJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = bodySchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError("Invalid lifecycle action.");
  }

  const launch = await getLaunchByMint(parsed.data.mint);
  if (!launch) {
    return NextResponse.json({ error: "Launch not found" }, { status: 404 });
  }

  if (launch.ownerUserId !== authResult.session.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    if (parsed.data.action === "retire") {
      const check = canRetireLaunch(launch);
      if (!check.ok) return jsonError(check.reason, 409);

      const updated = await retireLaunch({ launch });
      return NextResponse.json({ launch: updated, message: "Coin archived. You can launch a new one." });
    }

    const check = canStartEraIiSunset(launch);
    if (!check.ok) return jsonError(check.reason, 409);

    const updated = await beginGenesisSunset({
      launch,
      successorMint: parsed.data.successorMint,
    });

    return NextResponse.json({
      launch: updated,
      message:
        "Genesis sunset started. Launch your Era II coin, then the Genesis chart will freeze to the antique lane.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Lifecycle action failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

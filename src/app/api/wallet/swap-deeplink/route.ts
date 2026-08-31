import { NextRequest, NextResponse } from "next/server";
import { buildSwapDeeplinks } from "@/lib/wallet/phantom-deeplink";
import { jsonError, rateLimit } from "@/lib/security/api-guard";

const MINT_PATTERN = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

/**
 * Returns Jupiter + Phantom universal links for external wallet swaps.
 * GroundCover does not sign transactions here — Phantom extension handles that.
 */
export async function GET(request: NextRequest) {
  const limited = rateLimit(request, "swap-deeplink", 120);
  if (limited) return limited;

  const mint = request.nextUrl.searchParams.get("mint")?.trim();
  const sideParam = request.nextUrl.searchParams.get("side")?.trim().toLowerCase();
  const side = sideParam === "sell" ? "sell" : "buy";

  if (!mint || !MINT_PATTERN.test(mint)) {
    return jsonError("Valid mint query param is required.", 400);
  }

  return NextResponse.json({
    ok: true,
    provider: "phantom-extension",
    integration: "external",
    ...buildSwapDeeplinks(mint, side),
    installExtension: "/extensions/groundcover-phantom-bridge",
    notes:
      "Install the GroundCover Phantom Bridge browser extension. Swaps open in Phantom + Jupiter, not inside GroundCover.",
  });
}

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  getLaunchByMint,
  getLaunchesByOwner,
  registerLaunch,
  updateLaunch,
} from "@/lib/launch/registry";
import { beginGenesisSunset } from "@/lib/launch/lifecycle-actions";
import {
  canArtistLaunchNewCoin,
  canStartEraIiSunset,
  resolveLifecycleStatus,
} from "@/lib/launch/lifecycle";
import { validateLaunchFanGuardrails } from "@/lib/launch/fan-guardrails";
import { normalizeLaunchConfig } from "@/lib/launch/types";
import { verifyLaunchMint } from "@/lib/launch/verify-mint";
import { getRpcConnection } from "@/lib/solana";
import {
  jsonError,
  rateLimit,
  readJsonBody,
  requireAuth,
  requireDevMode,
} from "@/lib/security/api-guard";
import {
  patchLaunchSchema,
  registerLaunchSchema,
  sanitizeMintParam,
} from "@/lib/security/validation";

export async function GET(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId);
  if (limited) return limited;

  const mint = sanitizeMintParam(request.nextUrl.searchParams.get("mint"));

  try {
    if (mint) {
      const launch = await getLaunchByMint(mint);
      if (!launch) {
        return NextResponse.json({ error: "Launch not found" }, { status: 404 });
      }

      if (launch.ownerUserId !== authResult.session.userId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      return NextResponse.json({ launch });
    }

    const launches = await getLaunchesByOwner(authResult.session.userId);
    return NextResponse.json({ launches });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load launches";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const authResult = await requireDevMode();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 5);
  if (limited) return limited;

  const bodyResult = await readJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = registerLaunchSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError("Invalid launch payload");
  }

  if (parsed.data.creator !== parsed.data.artistWallet) {
    return jsonError("Artist wallet must match the connected launch wallet");
  }

  if (
    parsed.data.launchPartner &&
    parsed.data.launchPartner.wallet === parsed.data.artistWallet
  ) {
    return jsonError("Launch partner wallet must differ from the artist wallet");
  }

  const fanGuardrailErrors = validateLaunchFanGuardrails({
    config: parsed.data.config,
    affiliatedWallets: parsed.data.affiliatedWallets ?? [],
    artistWallet: parsed.data.artistWallet,
    affiliatedDisclosureAt: parsed.data.affiliatedDisclosureAt,
  });
  if (fanGuardrailErrors.length > 0) {
    return jsonError(fanGuardrailErrors[0]?.message ?? "Launch fan guardrails failed", 422);
  }

  const onChain = await verifyLaunchMint(getRpcConnection(), parsed.data.mint);
  if (!onChain.verified) {
    return NextResponse.json(
      {
        error: "On-chain safeguards verification failed",
        details: onChain.errors,
      },
      { status: 422 },
    );
  }

  const session = await auth();

  const ownerLaunches = await getLaunchesByOwner(authResult.session.userId);
  const predecessorMint = parsed.data.predecessorMint;

  if (predecessorMint) {
    const predecessor = await getLaunchByMint(predecessorMint);
    if (!predecessor || predecessor.ownerUserId !== authResult.session.userId) {
      return jsonError("Invalid predecessor mint for Era II launch.");
    }
    const predStatus = resolveLifecycleStatus(predecessor);
    if (predStatus === "live") {
      const eraCheck = canStartEraIiSunset(predecessor);
      if (!eraCheck.ok) return jsonError(eraCheck.reason, 409);
    } else if (predStatus !== "sunset_notice" && predStatus !== "sunset_closing") {
      return jsonError("Predecessor must be a graduated coin ready for Era II sunset.", 409);
    }
  } else {
    const launchCheck = canArtistLaunchNewCoin(ownerLaunches);
    if (!launchCheck.allowed) {
      return jsonError(launchCheck.reason, 409);
    }
  }

  try {
    const launch = await registerLaunch({
      ...parsed.data,
      config: normalizeLaunchConfig(parsed.data.config),
      onChainVerified: true,
      ownerUserId: authResult.session.userId,
      ownerEmail: session?.user?.email ?? undefined,
      creator: parsed.data.creator,
      lifecycleStatus: "live",
      predecessorMint,
    });

    if (predecessorMint) {
      const predecessor = await getLaunchByMint(predecessorMint);
      if (predecessor && resolveLifecycleStatus(predecessor) === "live") {
        await beginGenesisSunset({
          launch: predecessor,
          successorMint: launch.mint,
        });
      } else if (predecessor) {
        await updateLaunch(predecessorMint, { successorMint: launch.mint });
      }
    }

    return NextResponse.json({ launch });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to register launch";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const authResult = await requireDevMode();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 10);
  if (limited) return limited;

  const bodyResult = await readJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = patchLaunchSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError("Invalid update payload");
  }

  const existing = await getLaunchByMint(parsed.data.mint);
  if (!existing) {
    return NextResponse.json({ error: "Launch not found" }, { status: 404 });
  }

  if (existing.ownerUserId !== authResult.session.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { mint, ...patch } = parsed.data;
    const nextStatus =
      patch.status ??
      (patch.lpLockVerified && (patch.poolAddress ?? existing.poolAddress)
        ? "verified"
        : existing.status);

    const launch = await updateLaunch(mint, {
      ...patch,
      status: nextStatus,
    });
    return NextResponse.json({ launch });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update launch";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

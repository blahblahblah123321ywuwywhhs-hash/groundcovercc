/**
 * DrakeCoin graduation + Genesis antique lifecycle.
 *
 * Bridge policy: **none** — Genesis stays a collectible; Era II is a fresh live coin.
 */

import type {
  ArtistGraduationTrack,
  GraduationDisplayTier,
  RegisteredLaunch,
} from "@/lib/launch/types";
import type { TokenDetail } from "@/lib/types";
import { getBirthdayFeeShareStatus } from "@/lib/launch/graduation-fees";

export const ERA_BRIDGE_POLICY = "none" as const;

export type EraBridgePolicy = typeof ERA_BRIDGE_POLICY;

export type { ArtistGraduationTrack, GraduationDisplayTier };

/** Spotify monthly listeners at or above this → mainstream graduation track. */
export const MAINSTREAM_LISTENER_THRESHOLD = 500_000;

export const GRADUATION_STREAK_DAYS = 7;

export const GRADUATION_TRACK_GATES = {
  mainstream: {
    minAgeDays: 90,
    minHolders: 1000,
    minLiquiditySol: 50,
    minWeeklyVolumeSol: 100,
  },
  underground: {
    minAgeDays: 60,
    minHolders: 500,
    minLiquiditySol: 25,
    minWeeklyVolumeSol: 50,
  },
} as const;

export const SHARED_GRADUATION_GATES = {
  requireLpLock: true,
  oneLiveCoinPerArtist: true,
} as const;

/**
 * Graduation birthday present — split **platform fee only** for 90 days, then 100% platform.
 * On-chain fee lands in PLATFORM_FEE_WALLET; artist share is accrued for payout (Jupiter = 1 wallet/swap).
 */
export const GRADUATION_BIRTHDAY_FEE_SHARE = {
  durationDays: 90,
  platformSharePct: 70,
  artistSharePct: 30,
} as const;

export interface GraduationBirthdayFeeShareStatus {
  active: boolean;
  ended: boolean;
  platformSharePct: number;
  artistSharePct: number;
  endsAt: number | null;
  daysRemaining: number;
}

export const GRADUATION_REWARDS = {
  sameCoin: {
    artistAllocationIncreasePct: 0,
    birthdayFeeShare: GRADUATION_BIRTHDAY_FEE_SHARE,
    unlockBuybackTreasury: true,
    unlockMerchAndBeatGates: true,
    /** Full Stack Exchange (more listings, wider RAP band). Basic opens when launch week ends. */
    unlockStackExchangeFull: true,
  },
  nextEraLaunch: {
    /** Bonus on default artist alloc for a *new* era after a graduated Genesis. */
    defaultAllocationBonusPct: 2,
    maxAllocationStillCappedAt: 15,
  },
} as const;

export const GENESIS_SUNSET = {
  noticeDays: 30,
  closingWindowDays: 7,
} as const;

export interface GraduationGateProgress {
  required: number;
  current: number;
  met: boolean;
  label: string;
}

export interface GraduationProgressSnapshot {
  tier: GraduationDisplayTier;
  track: ArtistGraduationTrack;
  trackLabel: string;
  graduated: boolean;
  graduatedAt: number | null;
  allMet: boolean;
  overallPercent: number;
  birthdayFeeShare: GraduationBirthdayFeeShareStatus;
  gates: {
    age: GraduationGateProgress;
    holders: GraduationGateProgress;
    liquidity: GraduationGateProgress;
    volume: GraduationGateProgress;
    lpLock: { met: boolean; label: string };
    streak: GraduationGateProgress;
  };
}

export function resolveGraduationTrack(params: {
  explicitTrack?: ArtistGraduationTrack | null;
  spotifyMonthlyListeners?: number | null;
}): ArtistGraduationTrack {
  if (params.explicitTrack) return params.explicitTrack;
  if ((params.spotifyMonthlyListeners ?? 0) >= MAINSTREAM_LISTENER_THRESHOLD) {
    return "mainstream";
  }
  return "underground";
}

function parseHolderCount(raw: string | undefined): number {
  if (!raw) return 0;
  const normalized = raw.replace(/,/g, "").trim();
  const value = Number(normalized);
  return Number.isFinite(value) ? value : 0;
}

function estimateWeeklyVolumeSol(token: TokenDetail): number {
  const solPriceUsd = 150;
  const volumeUsd = token.volume24hUsd * 7;
  return volumeUsd / solPriceUsd;
}

function estimateLiquiditySol(token: TokenDetail, launch: RegisteredLaunch | null): number {
  if (launch?.liquiditySol && launch.liquiditySol > 0) return launch.liquiditySol;
  const solPriceUsd = 150;
  return token.liquidityUsd / solPriceUsd;
}

function gatePercent(current: number, required: number): number {
  if (required <= 0) return 100;
  return Math.min(100, Math.round((current / required) * 100));
}

export function buildGraduationProgressSnapshot(params: {
  launch: RegisteredLaunch | null;
  token: TokenDetail;
  holderCount?: string;
  spotifyMonthlyListeners?: number | null;
  streakDays?: number;
  now?: number;
}): GraduationProgressSnapshot | null {
  const { launch, token } = params;
  if (!launch) return null;

  const now = params.now ?? Date.now();
  const track = resolveGraduationTrack({
    explicitTrack: launch.graduationTrack,
    spotifyMonthlyListeners: params.spotifyMonthlyListeners,
  });
  const gates = GRADUATION_TRACK_GATES[track];
  const ageDays = Math.max(0, Math.floor((now - launch.createdAt) / 86_400_000));
  const holders = parseHolderCount(params.holderCount);
  const liquiditySol = estimateLiquiditySol(token, launch);
  const weeklyVolumeSol = estimateWeeklyVolumeSol(token);
  const streakDays = params.streakDays ?? 0;
  const lpLockMet = launch.lpLockVerified;

  const ageGate: GraduationGateProgress = {
    label: "Days live",
    required: gates.minAgeDays,
    current: ageDays,
    met: ageDays >= gates.minAgeDays,
  };
  const holdersGate: GraduationGateProgress = {
    label: "Holders",
    required: gates.minHolders,
    current: holders,
    met: holders >= gates.minHolders,
  };
  const liquidityGate: GraduationGateProgress = {
    label: "Pool liquidity (SOL)",
    required: gates.minLiquiditySol,
    current: Math.round(liquiditySol),
    met: liquiditySol >= gates.minLiquiditySol,
  };
  const volumeGate: GraduationGateProgress = {
    label: "Weekly volume (SOL)",
    required: gates.minWeeklyVolumeSol,
    current: Math.round(weeklyVolumeSol),
    met: weeklyVolumeSol >= gates.minWeeklyVolumeSol,
  };
  const streakGate: GraduationGateProgress = {
    label: "Streak (days all gates met)",
    required: GRADUATION_STREAK_DAYS,
    current: streakDays,
    met: streakDays >= GRADUATION_STREAK_DAYS,
  };

  const numericGates = [ageGate, holdersGate, liquidityGate, volumeGate];
  const allNumericMet = numericGates.every((gate) => gate.met);
  const allMet =
    allNumericMet && lpLockMet && streakGate.met && !launch.graduatedAt;

  const overallPercent = Math.round(
    (numericGates.reduce((sum, gate) => sum + gatePercent(gate.current, gate.required), 0) +
      (lpLockMet ? 100 : 0) +
      gatePercent(streakGate.current, streakGate.required)) /
      (numericGates.length + 2),
  );

  const tier: GraduationDisplayTier = launch.graduatedAt
    ? launch.displayTier === "genesis_antique"
      ? "genesis_antique"
      : "drakecoin"
    : launch.displayTier ?? "launch";

  return {
    tier,
    track,
    trackLabel: track === "mainstream" ? "Mainstream" : "Underground",
    graduated: Boolean(launch.graduatedAt),
    graduatedAt: launch.graduatedAt ?? null,
    allMet,
    overallPercent: launch.graduatedAt ? 100 : overallPercent,
    birthdayFeeShare: getBirthdayFeeShareStatus(launch, now),
    gates: {
      age: ageGate,
      holders: holdersGate,
      liquidity: liquidityGate,
      volume: volumeGate,
      lpLock: { met: lpLockMet, label: "LP lock verified" },
      streak: streakGate,
    },
  };
}

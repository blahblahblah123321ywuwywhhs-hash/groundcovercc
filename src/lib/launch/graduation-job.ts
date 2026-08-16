import { awardBadge } from "@/lib/badges/award";
import { graduationFeeShareEndsAt } from "@/lib/launch/graduation-fees";
import { fetchTokenDetail } from "@/lib/gecko";
import {
  buildGraduationProgressSnapshot,
  GRADUATION_STREAK_DAYS,
} from "@/lib/launch/graduation";
import { updateGraduationStreak } from "@/lib/launch/graduation-streak-store";
import { countUniqueBuyers } from "@/lib/launch/first-buy-store";
import { getAllLaunches, updateLaunch } from "@/lib/launch/registry";
import type { RegisteredLaunch } from "@/lib/launch/types";
import { getUserById } from "@/lib/users/registry";

function estimateHolders(txns24h: number, ageMinutes: number, trackedBuyers: number): number {
  return Math.max(trackedBuyers, Math.round(txns24h * 0.15 + ageMinutes / 10), 1);
}

export interface GraduationJobResult {
  checked: number;
  graduated: string[];
  streakUpdates: Array<{ mint: string; streakDays: number }>;
  errors: Array<{ mint: string; error: string }>;
}

export async function runGraduationJob(now = Date.now()): Promise<GraduationJobResult> {
  const launches = await getAllLaunches();
  const result: GraduationJobResult = {
    checked: 0,
    graduated: [],
    streakUpdates: [],
    errors: [],
  };

  for (const launch of launches) {
    if (launch.graduatedAt) continue;
    if (launch.lifecycleStatus === "archived" || launch.displayTier === "genesis_antique") {
      continue;
    }
    if (!launch.poolAddress && !launch.mint) continue;

    result.checked += 1;

    try {
      await processLaunchGraduation(launch, now, result);
    } catch (error) {
      result.errors.push({
        mint: launch.mint,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  return result;
}

async function processLaunchGraduation(
  launch: RegisteredLaunch,
  now: number,
  result: GraduationJobResult,
): Promise<void> {
  const pool = launch.poolAddress ?? launch.mint;
  const token = await fetchTokenDetail(pool);
  if (!token) return;

  const owner = await getUserById(launch.ownerUserId);
  const trackedBuyers = await countUniqueBuyers(launch.mint);
  const holderEstimate = estimateHolders(token.txns24h, token.ageMinutes, trackedBuyers);

  const snapshot = buildGraduationProgressSnapshot({
    launch,
    token,
    holderCount: String(holderEstimate),
    spotifyMonthlyListeners: owner?.spotifyMonthlyListeners,
    streakDays: launch.graduationStreakDays ?? 0,
    now,
  });

  if (!snapshot) return;

  const numericGatesMet =
    snapshot.gates.age.met &&
    snapshot.gates.holders.met &&
    snapshot.gates.liquidity.met &&
    snapshot.gates.volume.met &&
    snapshot.gates.lpLock.met;

  const streakDays = await updateGraduationStreak(launch.mint, numericGatesMet);
  result.streakUpdates.push({ mint: launch.mint, streakDays });

  await updateLaunch(launch.mint, { graduationStreakDays: streakDays });

  if (!numericGatesMet || streakDays < GRADUATION_STREAK_DAYS) return;

  const graduatedAt = now;
  const feeShareEndsAt = graduationFeeShareEndsAt(graduatedAt);
  await updateLaunch(launch.mint, {
    graduatedAt,
    displayTier: "drakecoin",
    graduationStreakDays: streakDays,
    graduationFeeShareEndsAt: feeShareEndsAt,
    buybackTreasuryUnlockedAt: graduatedAt,
  });

  await awardBadge(launch.ownerUserId, {
    badgeId: "drakecoin_graduate",
    mint: launch.mint,
    symbol: launch.config.symbol,
    year: new Date(graduatedAt).getFullYear(),
  });

  result.graduated.push(launch.mint);
}

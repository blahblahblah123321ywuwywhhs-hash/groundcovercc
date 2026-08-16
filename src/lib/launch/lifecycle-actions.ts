import { fetchOhlcv } from "@/lib/gecko";
import { saveFrozenChartSnapshot } from "@/lib/launch/frozen-chart-store";
import {
  buildAntiqueFreezeTimestamp,
  buildSunsetTimestamps,
  canRetireLaunch,
  canStartEraIiSunset,
} from "@/lib/launch/lifecycle";
import { updateLaunch } from "@/lib/launch/registry";
import type { RegisteredLaunch } from "@/lib/launch/types";

export async function retireLaunch(params: {
  launch: RegisteredLaunch;
  now?: number;
}): Promise<RegisteredLaunch> {
  const check = canRetireLaunch(params.launch);
  if (!check.ok) throw new Error(check.reason);

  const now = params.now ?? Date.now();
  const updated = await updateLaunch(params.launch.mint, {
    lifecycleStatus: "archived",
    archivedAt: now,
    retireReason: "artist_retire",
  });

  if (!updated) throw new Error("Failed to retire launch");
  return updated;
}

export async function beginGenesisSunset(params: {
  launch: RegisteredLaunch;
  successorMint?: string;
  now?: number;
}): Promise<RegisteredLaunch> {
  const check = canStartEraIiSunset(params.launch);
  if (!check.ok) throw new Error(check.reason);

  const now = params.now ?? Date.now();
  const { sunsetNoticeAt, sunsetClosingAt } = buildSunsetTimestamps(now);

  const updated = await updateLaunch(params.launch.mint, {
    lifecycleStatus: "sunset_notice",
    sunsetNoticeAt,
    sunsetClosingAt,
    successorMint: params.successorMint,
    retireReason: "era_ii_sunset",
  });

  if (!updated) throw new Error("Failed to start Genesis sunset");
  return updated;
}

export async function advanceSunsetToClosing(
  launch: RegisteredLaunch,
  now = Date.now(),
): Promise<RegisteredLaunch | null> {
  if (launch.lifecycleStatus !== "sunset_notice" || !launch.sunsetClosingAt) return null;
  if (now < launch.sunsetClosingAt) return null;

  return updateLaunch(launch.mint, {
    lifecycleStatus: "sunset_closing",
  });
}

export async function finalizeGenesisAntique(
  launch: RegisteredLaunch,
  now = Date.now(),
): Promise<RegisteredLaunch | null> {
  if (launch.lifecycleStatus !== "sunset_closing" && launch.lifecycleStatus !== "sunset_notice") {
    return null;
  }

  const freezeAt = buildAntiqueFreezeTimestamp(launch, now);
  if (now < freezeAt && launch.lifecycleStatus === "sunset_closing") return null;

  const pool = launch.poolAddress ?? launch.mint;
  const candles = await fetchOhlcv(pool);
  const lastClose = candles.at(-1)?.close ?? launch.frozenChartPriceUsd ?? 0;

  await saveFrozenChartSnapshot({
    mint: launch.mint,
    poolAddress: pool,
    frozenAt: now,
    priceUsd: lastClose,
    candles,
  });

  return updateLaunch(launch.mint, {
    lifecycleStatus: "genesis_antique",
    displayTier: "genesis_antique",
    chartFrozenAt: now,
    frozenChartPriceUsd: lastClose,
  });
}

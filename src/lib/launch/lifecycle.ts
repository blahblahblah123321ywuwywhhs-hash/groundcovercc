import { GENESIS_SUNSET } from "@/lib/launch/graduation";
import type { LaunchLifecycleStatus, RegisteredLaunch } from "@/lib/launch/types";

export function resolveLifecycleStatus(launch: RegisteredLaunch): LaunchLifecycleStatus {
  if (launch.lifecycleStatus) return launch.lifecycleStatus;
  if (launch.displayTier === "genesis_antique" || launch.chartFrozenAt) {
    return "genesis_antique";
  }
  if (launch.archivedAt) return "archived";
  return "live";
}

/** Blocks a second live launch — sunset/archived/antique coins do not block Era II / relaunch. */
export function blocksNewLaunch(launch: RegisteredLaunch): boolean {
  return resolveLifecycleStatus(launch) === "live";
}

export function isDiscoverableLaunch(launch: RegisteredLaunch, now = Date.now()): boolean {
  const status = resolveLifecycleStatus(launch);
  if (status === "archived" || status === "genesis_antique") return false;
  if (status === "sunset_notice" || status === "sunset_closing") return false;
  return status === "live" && Boolean(launch.poolAddress);
}

export function isSwapEnabled(launch: RegisteredLaunch | null | undefined, now = Date.now()): boolean {
  if (!launch) return true;
  const status = resolveLifecycleStatus(launch);
  if (status === "archived" || status === "genesis_antique") return false;
  if (status === "sunset_closing") {
    return now < (launch.sunsetClosingAt ?? 0) + GENESIS_SUNSET.closingWindowDays * 86_400_000;
  }
  if (status === "sunset_notice") return true;
  return status === "live";
}

export function isBuyEnabled(launch: RegisteredLaunch | null | undefined, now = Date.now()): boolean {
  if (!isSwapEnabled(launch, now)) return false;
  if (launch?.premiereEnabled && launch.premiereAt && now < launch.premiereAt) {
    return false;
  }
  const status = launch ? resolveLifecycleStatus(launch) : "live";
  return status !== "sunset_closing";
}

export function isChartFrozen(launch: RegisteredLaunch | null | undefined): boolean {
  if (!launch) return false;
  return (
    resolveLifecycleStatus(launch) === "genesis_antique" ||
    Boolean(launch.chartFrozenAt)
  );
}

export function getActiveBlockingLaunch(launches: RegisteredLaunch[]): RegisteredLaunch | null {
  return launches.find((launch) => blocksNewLaunch(launch)) ?? null;
}

export function canArtistLaunchNewCoin(
  launches: RegisteredLaunch[],
): { allowed: true } | { allowed: false; reason: string; blockingMint?: string } {
  const blocking = getActiveBlockingLaunch(launches);
  if (!blocking) return { allowed: true };

  return {
    allowed: false,
    reason:
      "You already have a live coin. Retire it (if it never graduated) or start Era II sunset (if it graduated) before launching again.",
    blockingMint: blocking.mint,
  };
}

export function canRetireLaunch(launch: RegisteredLaunch): { ok: true } | { ok: false; reason: string } {
  const status = resolveLifecycleStatus(launch);
  if (status !== "live") {
    return { ok: false, reason: "Only a live coin can be retired." };
  }
  if (launch.graduatedAt) {
    return {
      ok: false,
      reason:
        "Graduated DrakeCoin coins use Era II sunset (Genesis → antique), not archive retire.",
    };
  }
  return { ok: true };
}

export function canStartEraIiSunset(
  launch: RegisteredLaunch,
): { ok: true } | { ok: false; reason: string } {
  const status = resolveLifecycleStatus(launch);
  if (status !== "live") {
    return { ok: false, reason: "Only a live graduated coin can start Era II sunset." };
  }
  if (!launch.graduatedAt) {
    return { ok: false, reason: "Coin must graduate before Era II. Use retire for dead launches." };
  }
  return { ok: true };
}

export function buildSunsetTimestamps(now = Date.now()): {
  sunsetNoticeAt: number;
  sunsetClosingAt: number;
} {
  const sunsetNoticeAt = now;
  const sunsetClosingAt = now + GENESIS_SUNSET.noticeDays * 86_400_000;
  return { sunsetNoticeAt, sunsetClosingAt };
}

export function buildAntiqueFreezeTimestamp(launch: RegisteredLaunch, now = Date.now()): number {
  const closingStart = launch.sunsetClosingAt ?? now;
  return closingStart + GENESIS_SUNSET.closingWindowDays * 86_400_000;
}

export function getLifecycleLabel(launch: RegisteredLaunch): string {
  const status = resolveLifecycleStatus(launch);
  switch (status) {
    case "live":
      return launch.graduatedAt ? "DrakeCoin · live" : "Live";
    case "sunset_notice":
      return "Genesis sunset · notice";
    case "sunset_closing":
      return "Genesis sunset · closing";
    case "archived":
      return "Archived";
    case "genesis_antique":
      return "Genesis antique";
    default:
      return "Unknown";
  }
}

/**
 * Stack Exchange — collector lane (Roblox-style listings, RAP pricing).
 * Opens after 7 days from launch. Full tier on graduation. Antique on Genesis seal.
 */

import { resolveLifecycleStatus } from "@/lib/launch/lifecycle";
import type { RegisteredLaunch } from "@/lib/launch/types";

/** none = pool only · basic = after week 1 · full = graduated · antique = genesis sealed */
export type StackExchangeTier = "none" | "basic" | "full" | "antique";

export const STACK_EXCHANGE = {
  /** Days after trading starts before collector listings unlock. */
  unlockAfterDays: 7,
  basicMaxOpenListings: 1,
  fullMaxOpenListings: 5,
  basicMinRapMultiple: 0.5,
  basicMaxRapMultiple: 2,
  fullMinRapMultiple: 0.25,
  fullMaxRapMultiple: 4,
  /** Future launch template — not tied to graduation. */
  plannedSupplyV2: 1_000_000,
} as const;

export function getTradingStartedAt(launch: RegisteredLaunch): number {
  if (launch.premiereAt) return launch.premiereAt;
  const launchPeriodMs = launch.config.launchPeriodHours * 3_600_000;
  if (launch.launchEndsAt > launchPeriodMs) {
    return launch.launchEndsAt - launchPeriodMs;
  }
  return launch.createdAt;
}

export function stackExchangeUnlockAt(launch: RegisteredLaunch): number {
  return getTradingStartedAt(launch) + STACK_EXCHANGE.unlockAfterDays * 86_400_000;
}

export function isStackExchangeUnlocked(launch: RegisteredLaunch, now = Date.now()): boolean {
  return now >= stackExchangeUnlockAt(launch);
}

export function resolveStackExchangeTier(
  launch: RegisteredLaunch,
  now = Date.now(),
): StackExchangeTier {
  const status = resolveLifecycleStatus(launch);

  if (status === "genesis_antique") return "antique";
  if (launch.graduatedAt) return "full";
  if (isStackExchangeUnlocked(launch, now)) return "basic";
  return "none";
}

export function canAccessStackExchange(launch: RegisteredLaunch, now = Date.now()): boolean {
  return resolveStackExchangeTier(launch, now) !== "none";
}

export function stackExchangeTierLabel(tier: StackExchangeTier): string {
  switch (tier) {
    case "none":
      return "Pool only — Stack Exchange opens after week 1";
    case "basic":
      return "Stack Exchange · basic";
    case "full":
      return "Stack Exchange · full (graduated)";
    case "antique":
      return "Genesis antique collector market";
    default:
      return "Unknown";
  }
}

export function maxOpenStackListings(tier: StackExchangeTier): number {
  if (tier === "full" || tier === "antique") return STACK_EXCHANGE.fullMaxOpenListings;
  if (tier === "basic") return STACK_EXCHANGE.basicMaxOpenListings;
  return 0;
}

export function getRapBand(tier: StackExchangeTier): { minMultiple: number; maxMultiple: number } {
  if (tier === "basic") {
    return {
      minMultiple: STACK_EXCHANGE.basicMinRapMultiple,
      maxMultiple: STACK_EXCHANGE.basicMaxRapMultiple,
    };
  }
  return {
    minMultiple: STACK_EXCHANGE.fullMinRapMultiple,
    maxMultiple: STACK_EXCHANGE.fullMaxRapMultiple,
  };
}

export function daysUntilStackExchangeUnlock(launch: RegisteredLaunch, now = Date.now()): number {
  const remainingMs = stackExchangeUnlockAt(launch) - now;
  if (remainingMs <= 0) return 0;
  return Math.ceil(remainingMs / 86_400_000);
}

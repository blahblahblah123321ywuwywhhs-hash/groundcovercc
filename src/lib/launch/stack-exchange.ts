/**
 * Stack Exchange — collector lane (Roblox-style listings, RAP pricing).
 * Opens after launch week (basic) or on graduation (full). Never on day 1.
 */

import { resolveLifecycleStatus } from "@/lib/launch/lifecycle";
import type { RegisteredLaunch } from "@/lib/launch/types";
import { isLaunchPeriodActive } from "@/lib/launch/types";

/** none = pool only · basic = after launch week · full = graduated · antique = genesis sealed */
export type StackExchangeTier = "none" | "basic" | "full" | "antique";

export const STACK_EXCHANGE = {
  /** Listings must be between min× and max× the coin's RAP reference price. */
  listingMinRapMultiple: 0.25,
  listingMaxRapMultiple: 4,
  basicMaxOpenListings: 1,
  fullMaxOpenListings: 5,
  /** Future launch template — do not change FIXED_TOKEN_SUPPLY until v2 ships. */
  plannedSupplyV2: 1_000_000,
} as const;

export function resolveStackExchangeTier(
  launch: RegisteredLaunch,
  now = Date.now(),
): StackExchangeTier {
  const status = resolveLifecycleStatus(launch);

  if (status === "genesis_antique") return "antique";
  if (launch.graduatedAt) return "full";
  if (!isLaunchPeriodActive(launch, now)) return "basic";
  return "none";
}

export function canAccessStackExchange(launch: RegisteredLaunch, now = Date.now()): boolean {
  return resolveStackExchangeTier(launch, now) !== "none";
}

export function stackExchangeTierLabel(tier: StackExchangeTier): string {
  switch (tier) {
    case "none":
      return "Pool only (launch week)";
    case "basic":
      return "Stack Exchange · basic";
    case "full":
      return "Stack Exchange · full";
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

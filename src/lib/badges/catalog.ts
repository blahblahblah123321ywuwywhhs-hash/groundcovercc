import type { BadgeDefinition } from "@/lib/badges/types";

/** Badge catalog — mix of serial (OG rank) and Discord-style platform rarity. */
export const BADGE_CATALOG: Record<string, BadgeDefinition> = {
  genesis_buyer: {
    id: "genesis_buyer",
    kind: "serial",
    rarity: "rare",
    label: "Genesis buyer",
    description: "Bought during the original launch window. Shows your serial rank.",
  },
  genesis_sealed: {
    id: "genesis_sealed",
    kind: "milestone",
    rarity: "legendary",
    label: "Genesis sealed",
    description: "Held through chart freeze when the coin moved to the antique lane.",
  },
  drakecoin_graduate: {
    id: "drakecoin_graduate",
    kind: "milestone",
    rarity: "uncommon",
    label: "DrakeCoin graduate",
    description: "Coin hit graduation gates and unlocked DrakeCoin tier.",
  },
  launch_day: {
    id: "launch_day",
    kind: "milestone",
    rarity: "uncommon",
    label: "Launch day",
    description: "Supported the artist in the first 24 hours.",
  },
  top10_hoarder: {
    id: "top10_hoarder",
    kind: "milestone",
    rarity: "rare",
    label: "Top 10 hoarder",
    description: "Flex vault landed you in the top 10 holders.",
  },
  bug_hunter: {
    id: "bug_hunter",
    kind: "platform",
    rarity: "legendary",
    label: "Bug hunter",
    description: "Reported a critical issue before anyone else. Manually awarded.",
  },
  early_bot_dev: {
    id: "early_bot_dev",
    kind: "platform",
    rarity: "legendary",
    label: "Early bot dev",
    description: "Shipped an approved community tool in the first season. Manually awarded.",
  },
  og_2026: {
    id: "og_2026",
    kind: "milestone",
    rarity: "rare",
    label: "OG 2026",
    description: "Supported a GroundCover artist coin during the 2026 genesis era.",
  },
  beat_producer: {
    id: "beat_producer",
    kind: "platform",
    rarity: "uncommon",
    label: "Beat producer",
    description: "Sold or won a beat announcement auction on GroundCover.",
  },
};

export function getBadgeDefinition(badgeId: string): BadgeDefinition | null {
  return BADGE_CATALOG[badgeId] ?? null;
}

export function formatBadgeLabel(
  definition: BadgeDefinition,
  badge: { serialNumber?: number; year?: number; symbol?: string },
): string {
  if (definition.kind === "serial" && badge.serialNumber != null) {
    const year = badge.year ?? new Date().getFullYear();
    const symbol = badge.symbol ?? "coin";
    return `${year} ${symbol} buyer #${badge.serialNumber.toLocaleString()}`;
  }
  return definition.label;
}

export type BadgeRarity = "common" | "uncommon" | "rare" | "legendary";

export type BadgeKind = "serial" | "milestone" | "platform";

export interface BadgeDefinition {
  id: string;
  kind: BadgeKind;
  rarity: BadgeRarity;
  label: string;
  description: string;
}

export interface UserBadge {
  badgeId: string;
  /** Serial / rank badges — e.g. Genesis buyer #1 */
  serialNumber?: number;
  mint?: string;
  symbol?: string;
  year?: number;
  awardedAt: number;
}

export const BADGE_RARITY_LABELS: Record<BadgeRarity, string> = {
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  legendary: "Legendary",
};

export const BADGE_RARITY_STYLES: Record<
  BadgeRarity,
  { border: string; bg: string; text: string }
> = {
  common: {
    border: "border-zinc-600/40",
    bg: "bg-zinc-800/60",
    text: "text-zinc-300",
  },
  uncommon: {
    border: "border-emerald-500/30",
    bg: "bg-emerald-500/10",
    text: "text-emerald-200",
  },
  rare: {
    border: "border-violet-500/40",
    bg: "bg-violet-500/10",
    text: "text-violet-200",
  },
  legendary: {
    border: "border-amber-400/40",
    bg: "bg-amber-500/10",
    text: "text-amber-200",
  },
};

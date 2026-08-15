import { awardBadges } from "@/lib/badges/award";
import { registerFirstBuy } from "@/lib/launch/first-buy-store";
import { getLaunchByMint } from "@/lib/launch/registry";
import { isLaunchPeriodActive } from "@/lib/launch/types";

const LAUNCH_DAY_MS = 24 * 60 * 60 * 1000;

export interface RecordFirstBuyInput {
  mint: string;
  wallet: string;
  userId: string | null;
  signature: string;
  symbol: string;
}

export interface RecordFirstBuyResult {
  serialNumber: number;
  isNew: boolean;
  badgesAwarded: string[];
}

export async function recordFirstBuyAndAwardBadges(
  input: RecordFirstBuyInput,
): Promise<RecordFirstBuyResult | null> {
  const launch = await getLaunchByMint(input.mint);
  if (!launch) return null;

  const { record, isNew } = await registerFirstBuy(input);
  if (!isNew || !input.userId) {
    return {
      serialNumber: record.serialNumber,
      isNew,
      badgesAwarded: [],
    };
  }

  const year = new Date(launch.createdAt).getFullYear();
  const badgesToAward: Array<{
    badgeId: string;
    serialNumber?: number;
    mint?: string;
    symbol?: string;
    year?: number;
  }> = [];

  if (isLaunchPeriodActive(launch)) {
    badgesToAward.push({
      badgeId: "genesis_buyer",
      serialNumber: record.serialNumber,
      mint: input.mint,
      symbol: input.symbol,
      year,
    });
  }

  if (Date.now() - launch.createdAt <= LAUNCH_DAY_MS) {
    badgesToAward.push({
      badgeId: "launch_day",
      mint: input.mint,
      symbol: input.symbol,
      year,
    });
  }

  if (year === 2026) {
    badgesToAward.push({ badgeId: "og_2026", year: 2026 });
  }

  const awarded = await awardBadges(input.userId, badgesToAward);

  return {
    serialNumber: record.serialNumber,
    isNew,
    badgesAwarded: awarded.map((badge) => badge.badgeId),
  };
}

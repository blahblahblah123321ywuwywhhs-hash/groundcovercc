import { FIXED_TOKEN_SUPPLY, LAUNCH_PARTNER_MAX_PCT } from "@/lib/launch/constants";
import type { RegisteredLaunch } from "@/lib/launch/types";

export interface SupplySplitSegment {
  id: string;
  label: string;
  percent: number;
  tokens: number;
  detail: string;
  color: string;
}

export interface SupplySplitBreakdown {
  totalSupply: number;
  segments: SupplySplitSegment[];
  summary: string;
}

const SEGMENT_COLORS = {
  artist: "#a78bfa",
  partner: "#f472b6",
  fans: "#67e8f9",
} as const;

/**
 * Fixed 1B supply split at launch.
 *
 * Artist + optional partner tokens go to vesting contracts and unlock on a schedule.
 * Everything else is fan market supply — seeded into the liquidity pool and bought by fans.
 */
export function buildSupplySplitBreakdown(launch: RegisteredLaunch): SupplySplitBreakdown {
  const artistPct = launch.config.devAllocationPct;
  const partnerPct = launch.launchPartner?.allocationPct ?? 0;
  const fanPct = Math.max(0, 100 - artistPct - partnerPct);
  const artistTokens = Math.floor(FIXED_TOKEN_SUPPLY * (artistPct / 100));
  const partnerTokens = Math.floor(FIXED_TOKEN_SUPPLY * (partnerPct / 100));
  const fanTokens = FIXED_TOKEN_SUPPLY - artistTokens - partnerTokens;

  const segments: SupplySplitSegment[] = [
    {
      id: "artist",
      label: "Artist allocation",
      percent: artistPct,
      tokens: artistTokens,
      detail: `${launch.config.vestingCliffDays}d cliff · ${launch.config.vestingDurationDays}d vesting · mint revoked after launch`,
      color: SEGMENT_COLORS.artist,
    },
  ];

  if (partnerPct > 0 && launch.launchPartner) {
    segments.push({
      id: "partner",
      label: "Launch partner",
      percent: partnerPct,
      detail: `${launch.launchPartner.displayName} · max ${LAUNCH_PARTNER_MAX_PCT}% · advisory only · same vesting rules`,
      tokens: partnerTokens,
      color: SEGMENT_COLORS.partner,
    });
  }

  segments.push({
    id: "fans",
    label: "Fan market",
    percent: fanPct,
    tokens: fanTokens,
    detail: `Fans buy from the pool · min ${launch.config.minLiquiditySol} SOL liquidity at launch · ${launch.config.maxWalletPct}% max wallet for first ${launch.config.launchPeriodHours}h`,
    color: SEGMENT_COLORS.fans,
  });

  return {
    totalSupply: FIXED_TOKEN_SUPPLY,
    segments,
    summary:
      partnerPct > 0
        ? `${artistPct}% artist + ${partnerPct}% partner vest off-chain schedule; ${fanPct}% is the fan float.`
        : `${artistPct}% artist vests over time; ${fanPct}% is what fans own when they buy.`,
  };
}

/** How artist tokens unlock over time (not extra minting). */
export function describeArtistVestingFlow(launch: RegisteredLaunch): string {
  const { devAllocationPct, vestingCliffDays, vestingDurationDays } = launch.config;
  return `${devAllocationPct}% (${Math.floor(
    (FIXED_TOKEN_SUPPLY * devAllocationPct) / 100,
  ).toLocaleString()} tokens) sits in a vesting vault. Nothing hits the artist wallet until day ${vestingCliffDays}, then unlocks linearly through day ${vestingDurationDays}.`;
}

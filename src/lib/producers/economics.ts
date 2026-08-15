/**
 * Producer economics on GroundCover.
 *
 * **Default:** producers sell beats on Beat Drops (separate marketplace, SOL bids).
 * **Optional:** rapper credits producers with a slice of *trade fees* — NOT token supply.
 *
 * Token supply % stays fan float + artist vesting. Producers should not get dev allocation
 * unless they are a formal launch partner (max 3%, same vesting).
 */

export const PRODUCER_POLICY = {
  /** Beat Drops is the primary producer revenue path. */
  primaryChannel: "beat_drops" as const,
  /** Max producers that can receive trade-fee credit on one coin. */
  maxFeeCreditsPerCoin: 3,
  /** Max combined fee share (bps of artist fee slice, not total swap). */
  maxCombinedFeeShareBps: 500,
  /** Producers do NOT receive token supply by default. */
  tokenSupplyByDefault: false,
} as const;

export interface ProducerFeeCredit {
  displayName: string;
  wallet: string;
  /** Optional linked GroundCover user for Beat Drops seller profile. */
  producerUserId?: string;
  /** Share of the artist's trade-fee slice, in basis points (100 = 1%). */
  feeShareBps: number;
}

export interface ProducerBeatListing {
  snippetId: string;
  producerUserId: string;
  artistUserId: string;
  /** Rapper can set rev-share on beat sale settlement (future). */
  artistRevSharePct?: number;
}

/** Validate producer fee credits on a coin. */
export function validateProducerFeeCredits(credits: ProducerFeeCredit[]): string | null {
  if (credits.length > PRODUCER_POLICY.maxFeeCreditsPerCoin) {
    return `At most ${PRODUCER_POLICY.maxFeeCreditsPerCoin} producer fee credits per coin.`;
  }

  const totalBps = credits.reduce((sum, credit) => sum + credit.feeShareBps, 0);
  if (totalBps > PRODUCER_POLICY.maxCombinedFeeShareBps) {
    return `Combined producer fee share cannot exceed ${PRODUCER_POLICY.maxCombinedFeeShareBps / 100}%.`;
  }

  for (const credit of credits) {
    if (credit.feeShareBps < 1 || credit.feeShareBps > 200) {
      return "Each producer fee share must be 1–200 bps of the artist fee slice.";
    }
  }

  return null;
}

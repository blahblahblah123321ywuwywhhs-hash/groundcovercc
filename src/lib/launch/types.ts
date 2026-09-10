import type { ProducerFeeCredit } from "@/lib/producers/economics";
import { ARTIST_ALLOCATION_MAX_PCT, FIXED_TOKEN_SUPPLY, LAUNCH_DEFAULTS, LAUNCH_PARTNER_MAX_PCT } from "./constants";

export interface AffiliatedWallet {
  label: string;
  wallet: string;
  /** Disclosed holding cap (% of supply). Combined sum capped at 5%. */
  holdCapPct: number;
}

export type ArtistGraduationTrack = "mainstream" | "underground";

export type GraduationDisplayTier = "launch" | "drakecoin" | "genesis_antique";

/** Retire/archive (dead launch) vs Genesis antique (graduated era ended). */
export type LaunchLifecycleStatus =
  | "live"
  | "sunset_notice"
  | "sunset_closing"
  | "archived"
  | "genesis_antique";

export type LaunchRetireReason = "artist_retire" | "era_ii_sunset" | "admin";

export type LaunchStatus = "minted" | "pending_liquidity" | "verified";
export type OwnershipModel = "artist";

export interface LaunchConfig {
  name: string;
  symbol: string;
  description: string;
  imageUrl: string;
  totalSupply: number;
  devAllocationPct: number;
  vestingCliffDays: number;
  vestingDurationDays: number;
  minLiquiditySol: number;
  maxWalletPct: number;
  launchPeriodHours: number;
  premiereEnabled?: boolean;
  premiereDelayHours?: number;
}

export interface LaunchSafeguards {
  fixedSupply: boolean;
  devAllocation: boolean;
  vesting: boolean;
  minLiquidity: boolean;
  maxWallet: boolean;
}

export interface VestingSchedule {
  totalAmount: number;
  cliffDays: number;
  durationDays: number;
  startTimestamp: number;
}

export interface VestingStatus {
  total: number;
  vested: number;
  claimed: number;
  claimable: number;
  nextUnlockAt: number | null;
}

export interface LaunchPartner {
  displayName: string;
  wallet: string;
  allocationPct: number;
  vestingCliffDays: number;
  vestingDurationDays: number;
}

export interface RegisteredLaunch {
  id: string;
  mint: string;
  poolAddress?: string;
  ownerUserId: string;
  ownerEmail?: string;
  creator: string;
  artistWallet: string;
  ownershipModel: OwnershipModel;
  status: LaunchStatus;
  config: LaunchConfig;
  safeguards: LaunchSafeguards;
  vesting: VestingSchedule;
  vestingAccount: string;
  liquiditySol: number;
  launchEndsAt: number;
  mintAuthorityRevoked: boolean;
  onChainVerified: boolean;
  lpLockVerified: boolean;
  lpLockUnlockAt?: number;
  launchPartner?: LaunchPartner | null;
  /** Mods, editors, friends — disclosed at launch; trade limits enforced. */
  affiliatedWallets?: AffiliatedWallet[];
  affiliatedDisclosureAt?: number;
  premiereAt?: number;
  premiereEnabled?: boolean;
  createdAt: number;
  /** Mainstream vs underground graduation gates. Defaults from Spotify listeners at launch. */
  graduationTrack?: ArtistGraduationTrack;
  displayTier?: GraduationDisplayTier;
  graduatedAt?: number;
  graduationFeeShareEndsAt?: number;
  graduationStreakDays?: number;
  /** Optional trade-fee credits for producers — not token supply. */
  producerFeeCredits?: ProducerFeeCredit[];
  lifecycleStatus?: LaunchLifecycleStatus;
  archivedAt?: number;
  retireReason?: LaunchRetireReason;
  /** Era II coin mint when this Genesis was sunset. */
  successorMint?: string;
  /** Graduated Genesis mint when this is an Era II relaunch. */
  predecessorMint?: string;
  sunsetNoticeAt?: number;
  sunsetClosingAt?: number;
  chartFrozenAt?: number;
  frozenChartPriceUsd?: number;
  buybackTreasuryUnlockedAt?: number;
}

export function defaultLaunchConfig(): LaunchConfig {
  return {
    name: "",
    symbol: "",
    description: "",
    imageUrl: "",
    ...LAUNCH_DEFAULTS,
    totalSupply: FIXED_TOKEN_SUPPLY,
  };
}

export function normalizeLaunchConfig(config: LaunchConfig): LaunchConfig {
  return {
    ...config,
    totalSupply: FIXED_TOKEN_SUPPLY,
  };
}

export function buildSafeguards(config: LaunchConfig): LaunchSafeguards {
  return {
    fixedSupply: config.totalSupply === FIXED_TOKEN_SUPPLY,
    devAllocation: config.devAllocationPct > 0 && config.devAllocationPct <= ARTIST_ALLOCATION_MAX_PCT,
    vesting:
      config.vestingCliffDays >= 0 &&
      config.vestingDurationDays > config.vestingCliffDays,
    minLiquidity: config.minLiquiditySol >= 1,
    maxWallet: config.maxWalletPct > 0 && config.maxWalletPct <= 5,
  };
}

export function allSafeguardsEnabled(safeguards: LaunchSafeguards): boolean {
  return Object.values(safeguards).every(Boolean);
}

export function computeAllocationAmounts(config: LaunchConfig): {
  devAmount: number;
  publicAmount: number;
} {
  const supply = FIXED_TOKEN_SUPPLY;
  const devAmount = Math.floor(supply * (config.devAllocationPct / 100));
  return {
    devAmount,
    publicAmount: supply - devAmount,
  };
}

export function computeVestingStatus(
  vesting: VestingSchedule,
  claimed = 0,
  now = Date.now(),
): VestingStatus {
  const elapsedMs = now - vesting.startTimestamp;
  const cliffMs = vesting.cliffDays * 86_400_000;
  const durationMs = vesting.durationDays * 86_400_000;

  if (elapsedMs < cliffMs) {
    return {
      total: vesting.totalAmount,
      vested: 0,
      claimed,
      claimable: 0,
      nextUnlockAt: vesting.startTimestamp + cliffMs,
    };
  }

  const vestingElapsed = Math.min(elapsedMs - cliffMs, durationMs - cliffMs);
  const vestingWindow = Math.max(durationMs - cliffMs, 1);
  const vested = Math.floor(
    vesting.totalAmount * (vestingElapsed / vestingWindow),
  );
  const claimable = Math.max(vested - claimed, 0);

  const fullyVested = elapsedMs >= durationMs;
  return {
    total: vesting.totalAmount,
    vested: fullyVested ? vesting.totalAmount : vested,
    claimed,
    claimable,
    nextUnlockAt: fullyVested ? null : vesting.startTimestamp + elapsedMs + 86_400_000,
  };
}

export function maxWalletAmount(config: LaunchConfig): number {
  return Math.floor(FIXED_TOKEN_SUPPLY * (config.maxWalletPct / 100));
}

export function isLaunchPeriodActive(launch: RegisteredLaunch, now = Date.now()): boolean {
  return now < launch.launchEndsAt;
}

export interface LaunchValidationError {
  field: string;
  message: string;
}

export function validateLaunchConfig(config: LaunchConfig): LaunchValidationError[] {
  const errors: LaunchValidationError[] = [];

  if (!config.name.trim()) errors.push({ field: "name", message: "Name is required" });
  if (!config.symbol.trim()) errors.push({ field: "symbol", message: "Symbol is required" });
  if (config.symbol.length > 10) {
    errors.push({ field: "symbol", message: "Symbol must be 10 characters or fewer" });
  }
  if (config.totalSupply !== FIXED_TOKEN_SUPPLY) {
    errors.push({
      field: "totalSupply",
      message: `Supply is fixed at ${FIXED_TOKEN_SUPPLY.toLocaleString()} tokens`,
    });
  }
  if (config.devAllocationPct < 1 || config.devAllocationPct > ARTIST_ALLOCATION_MAX_PCT) {
    errors.push({
      field: "devAllocationPct",
      message: `Artist allocation must be 1–${ARTIST_ALLOCATION_MAX_PCT}%`,
    });
  }
  if (config.vestingDurationDays <= config.vestingCliffDays) {
    errors.push({
      field: "vestingDurationDays",
      message: "Vesting duration must exceed cliff period",
    });
  }
  if (config.minLiquiditySol < 1) {
    errors.push({ field: "minLiquiditySol", message: "Minimum liquidity must be at least 1 SOL" });
  }
  if (config.maxWalletPct < 0.5 || config.maxWalletPct > 5) {
    errors.push({ field: "maxWalletPct", message: "Max wallet must be 0.5–5% of supply" });
  }
  if (config.launchPeriodHours < 1 || config.launchPeriodHours > 72) {
    errors.push({
      field: "launchPeriodHours",
      message: "Launch period must be 1–72 hours",
    });
  }

  return errors;
}

const SOLANA_BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function validateLaunchPartner(
  partner: LaunchPartner | null | undefined,
  artistWallet: string,
): LaunchValidationError[] {
  if (!partner) return [];

  const errors: LaunchValidationError[] = [];
  const name = partner.displayName.trim();
  const wallet = partner.wallet.trim();

  if (!name) {
    errors.push({ field: "launchPartner.displayName", message: "Launch partner name is required" });
  }

  if (!wallet) {
    errors.push({ field: "launchPartner.wallet", message: "Launch partner wallet is required" });
  } else if (!SOLANA_BASE58.test(wallet)) {
    errors.push({ field: "launchPartner.wallet", message: "Invalid launch partner wallet" });
  } else if (wallet === artistWallet) {
    errors.push({
      field: "launchPartner.wallet",
      message: "Launch partner wallet must differ from the artist wallet",
    });
  }

  if (partner.allocationPct < 1 || partner.allocationPct > LAUNCH_PARTNER_MAX_PCT) {
    errors.push({
      field: "launchPartner.allocationPct",
      message: `Launch partner allocation must be 1–${LAUNCH_PARTNER_MAX_PCT}%`,
    });
  }

  if (partner.vestingDurationDays <= partner.vestingCliffDays) {
    errors.push({
      field: "launchPartner.vestingDurationDays",
      message: "Launch partner vesting duration must exceed cliff period",
    });
  }

  return errors;
}

export function partnerAllocationAmount(partner: LaunchPartner): number {
  return Math.floor((FIXED_TOKEN_SUPPLY * partner.allocationPct) / 100);
}

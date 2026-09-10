import type {
  AffiliatedWallet,
  LaunchConfig,
  LaunchValidationError,
  RegisteredLaunch,
} from "./types";

/** Top-3 launch rules from docs/LAUNCH-RULES.md — enforced at register + trade time. */
export const FAN_GUARDRAIL_POLICY = {
  creatorAllocationMaxPct: 12,
  creatorVestingCliffDaysMin: 30,
  creatorVestingDurationDaysMin: 365,
  affiliatedCombinedHoldMaxPct: 5,
  affiliatedSellLockDays: 14,
  launchMaxWalletPctMax: 2,
  launchPeriodHoursMin: 24,
  maxAffiliatedWallets: 10,
} as const;

const SOLANA_BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function isInsiderWallet(launch: RegisteredLaunch, wallet: string): boolean {
  const normalized = wallet.trim();
  if (!normalized) return false;
  if (normalized === launch.artistWallet || normalized === launch.creator) return true;
  if (launch.launchPartner?.wallet === normalized) return true;
  return (launch.affiliatedWallets ?? []).some((entry) => entry.wallet === normalized);
}

export function validateCreatorAllocationAndVesting(
  config: LaunchConfig,
): LaunchValidationError[] {
  const errors: LaunchValidationError[] = [];

  if (config.devAllocationPct > FAN_GUARDRAIL_POLICY.creatorAllocationMaxPct) {
    errors.push({
      field: "devAllocationPct",
      message: `Creator allocation max ${FAN_GUARDRAIL_POLICY.creatorAllocationMaxPct}% (fans first — you unlock slowly)`,
    });
  }

  if (config.vestingCliffDays < FAN_GUARDRAIL_POLICY.creatorVestingCliffDaysMin) {
    errors.push({
      field: "vestingCliffDays",
      message: `Creator cliff must be at least ${FAN_GUARDRAIL_POLICY.creatorVestingCliffDaysMin} days`,
    });
  }

  if (config.vestingDurationDays < FAN_GUARDRAIL_POLICY.creatorVestingDurationDaysMin) {
    errors.push({
      field: "vestingDurationDays",
      message: `Creator vesting must run at least ${FAN_GUARDRAIL_POLICY.creatorVestingDurationDaysMin} days (1 year)`,
    });
  }

  return errors;
}

export function validateLaunchDayRules(config: LaunchConfig): LaunchValidationError[] {
  const errors: LaunchValidationError[] = [];

  if (config.maxWalletPct > FAN_GUARDRAIL_POLICY.launchMaxWalletPctMax) {
    errors.push({
      field: "maxWalletPct",
      message: `Launch-day buy limit max ${FAN_GUARDRAIL_POLICY.launchMaxWalletPctMax}% per wallet (small stacks for fans)`,
    });
  }

  if (config.launchPeriodHours < FAN_GUARDRAIL_POLICY.launchPeriodHoursMin) {
    errors.push({
      field: "launchPeriodHours",
      message: `Launch buy limits must run at least ${FAN_GUARDRAIL_POLICY.launchPeriodHoursMin} hours`,
    });
  }

  return errors;
}

export function validateAffiliatedWallets(
  wallets: AffiliatedWallet[],
  artistWallet: string,
): LaunchValidationError[] {
  const errors: LaunchValidationError[] = [];
  const seen = new Set<string>();
  let combinedHold = 0;

  for (let index = 0; index < wallets.length; index += 1) {
    const entry = wallets[index];
    const label = entry.label.trim();
    const wallet = entry.wallet.trim();
    const prefix = `affiliatedWallets[${index}]`;

    if (!label) {
      errors.push({
        field: `${prefix}.label`,
        message: "Affiliated wallet label is required (mod, editor, friend, etc.)",
      });
    }

    if (!wallet) {
      errors.push({
        field: `${prefix}.wallet`,
        message: "Affiliated wallet address is required",
      });
      continue;
    }

    if (!SOLANA_BASE58.test(wallet)) {
      errors.push({ field: `${prefix}.wallet`, message: "Invalid affiliated wallet address" });
      continue;
    }

    if (wallet === artistWallet) {
      errors.push({
        field: `${prefix}.wallet`,
        message: "Artist wallet is already tracked — list mods/friends only",
      });
    }

    if (seen.has(wallet)) {
      errors.push({ field: `${prefix}.wallet`, message: "Duplicate affiliated wallet" });
    }
    seen.add(wallet);

    if (entry.holdCapPct < 0 || entry.holdCapPct > FAN_GUARDRAIL_POLICY.affiliatedCombinedHoldMaxPct) {
      errors.push({
        field: `${prefix}.holdCapPct`,
        message: `Each affiliated cap must be 0–${FAN_GUARDRAIL_POLICY.affiliatedCombinedHoldMaxPct}%`,
      });
    }

    combinedHold += entry.holdCapPct;
  }

  if (combinedHold > FAN_GUARDRAIL_POLICY.affiliatedCombinedHoldMaxPct) {
    errors.push({
      field: "affiliatedWallets",
      message: `Affiliated wallets combined cap max ${FAN_GUARDRAIL_POLICY.affiliatedCombinedHoldMaxPct}%`,
    });
  }

  if (wallets.length > FAN_GUARDRAIL_POLICY.maxAffiliatedWallets) {
    errors.push({
      field: "affiliatedWallets",
      message: `Max ${FAN_GUARDRAIL_POLICY.maxAffiliatedWallets} affiliated wallets per launch`,
    });
  }

  return errors;
}

export function validateLaunchFanGuardrails(input: {
  config: LaunchConfig;
  affiliatedWallets: AffiliatedWallet[];
  artistWallet: string;
  affiliatedDisclosureAt?: number | null;
}): LaunchValidationError[] {
  const errors = [
    ...validateCreatorAllocationAndVesting(input.config),
    ...validateLaunchDayRules(input.config),
    ...validateAffiliatedWallets(input.affiliatedWallets, input.artistWallet),
  ];

  if (!input.affiliatedDisclosureAt) {
    errors.push({
      field: "affiliatedDisclosureAt",
      message: "Confirm affiliated wallet disclosure before launching",
    });
  }

  return errors;
}

export interface InsiderTradeGuardrailInput {
  launch: RegisteredLaunch;
  wallet: string;
  side: "buy" | "sell";
  now?: number;
}

export interface InsiderTradeGuardrailResult {
  canProceed: boolean;
  blockedReason: string | null;
}

export function evaluateInsiderTradeGuardrails(
  input: InsiderTradeGuardrailInput,
): InsiderTradeGuardrailResult {
  const { launch, wallet, side, now = Date.now() } = input;

  if (!isInsiderWallet(launch, wallet)) {
    return { canProceed: true, blockedReason: null };
  }

  if (side === "buy") {
    if (launch.premiereEnabled && launch.premiereAt && now < launch.premiereAt) {
      return {
        canProceed: false,
        blockedReason: "Insider wallets cannot buy before the public premiere — fans go first.",
      };
    }

    if (now < launch.launchEndsAt) {
      return {
        canProceed: false,
        blockedReason:
          "Insider wallets wait until the fan launch window ends before buying from the pool.",
      };
    }
  }

  if (side === "sell") {
    const sellLockUntil =
      launch.createdAt + FAN_GUARDRAIL_POLICY.affiliatedSellLockDays * 86_400_000;
    if (now < sellLockUntil) {
      return {
        canProceed: false,
        blockedReason: `Affiliated wallets are sell-locked for the first ${FAN_GUARDRAIL_POLICY.affiliatedSellLockDays} days.`,
      };
    }
  }

  return { canProceed: true, blockedReason: null };
}

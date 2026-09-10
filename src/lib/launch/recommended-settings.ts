import { LAUNCH_DEFAULTS } from "@/lib/launch/constants";
import { defaultLaunchConfig, type LaunchConfig } from "@/lib/launch/types";

/** GroundCover fan-safe preset — rappers should not need to tune these. */
export const RECOMMENDED_LAUNCH_PRESET = {
  devAllocationPct: LAUNCH_DEFAULTS.devAllocationPct,
  vestingCliffDays: LAUNCH_DEFAULTS.vestingCliffDays,
  vestingDurationDays: LAUNCH_DEFAULTS.vestingDurationDays,
  minLiquiditySol: LAUNCH_DEFAULTS.minLiquiditySol,
  maxWalletPct: LAUNCH_DEFAULTS.maxWalletPct,
  launchPeriodHours: LAUNCH_DEFAULTS.launchPeriodHours,
  liquiditySol: LAUNCH_DEFAULTS.minLiquiditySol,
  premiereEnabled: true,
  premiereDelayHours: 24,
  includePartner: false,
} as const;

export const RECOMMENDED_LAUNCH_STEPS = [
  {
    step: 1,
    title: "Connect wallet",
    body: "Use Phantom (or Solflare). Have at least 5 SOL ready — that seeds the fan pool.",
  },
  {
    step: 2,
    title: "Name your coin",
    body: "Pick a name + ticker (e.g. DrakeCoin / DRAKE). Hit Recommended — we set the safety rules.",
  },
  {
    step: 3,
    title: "Launch",
    body: "One button creates the token. Your artist tokens are time-locked — fans see that on the trust panel.",
  },
  {
    step: 4,
    title: "Add liquidity",
    body: "After mint, add the SOL to the pool and lock LP. Then your coin goes live for fans to stack.",
  },
] as const;

export const RECOMMENDED_LAUNCH_INCLUDES = [
  "Fixed 1 billion supply — nobody can mint more",
  "10% artist allocation, locked with a 30-day cliff then 1-year unlock",
  "2% max wallet for the first 24 hours (stops one wallet from buying everything)",
  "24-hour premiere countdown before trading (fans get a heads-up)",
  "5 SOL minimum liquidity — standard fan-safe drop size",
] as const;

export function buildRecommendedLaunchConfig(
  patch: Pick<LaunchConfig, "name" | "symbol"> &
    Partial<Pick<LaunchConfig, "description" | "imageUrl">>,
): LaunchConfig {
  return {
    ...defaultLaunchConfig(),
    ...patch,
    devAllocationPct: RECOMMENDED_LAUNCH_PRESET.devAllocationPct,
    vestingCliffDays: RECOMMENDED_LAUNCH_PRESET.vestingCliffDays,
    vestingDurationDays: RECOMMENDED_LAUNCH_PRESET.vestingDurationDays,
    minLiquiditySol: RECOMMENDED_LAUNCH_PRESET.minLiquiditySol,
    maxWalletPct: RECOMMENDED_LAUNCH_PRESET.maxWalletPct,
    launchPeriodHours: RECOMMENDED_LAUNCH_PRESET.launchPeriodHours,
    premiereEnabled: RECOMMENDED_LAUNCH_PRESET.premiereEnabled,
    premiereDelayHours: RECOMMENDED_LAUNCH_PRESET.premiereDelayHours,
  };
}

export function recommendedLiquiditySol(): string {
  return String(RECOMMENDED_LAUNCH_PRESET.liquiditySol);
}

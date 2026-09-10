export const TOKEN_DECIMALS = 6;

export const FIXED_TOKEN_SUPPLY = 1_000_000_000;

export const LAUNCH_DEFAULTS = {
  totalSupply: FIXED_TOKEN_SUPPLY,
  devAllocationPct: 10,
  vestingCliffDays: 30,
  vestingDurationDays: 365,
  minLiquiditySol: 5,
  maxWalletPct: 2,
  launchPeriodHours: 24,
} as const;

export const LAUNCH_STEPS = [
  "Configure",
  "Create Token",
  "Add Liquidity",
  "Review",
] as const;

export type LaunchStep = (typeof LAUNCH_STEPS)[number];

export const SAFEGUARD_LABELS = {
  fixedSupply: "Fixed 1B Supply",
  devAllocation: "Artist Allocation Cap",
  vesting: "Artist Token Lock",
  minLiquidity: "Min Liquidity",
  maxWallet: "Launch Buy Limit",
} as const;

export const ARTIST_ALLOCATION_MAX_PCT = 15;

export const LAUNCH_PARTNER_MAX_PCT = 3;

export const LAUNCH_PARTNER_ROLE = {
  id: "launch_advisor",
  title: "Launch partner",
  summary:
    "Optional memecoin advisor who helps with strategy and liquidity. Advisory only — no mint, freeze, or LP control.",
} as const;

export const OWNERSHIP_MODEL = {
  id: "artist",
  title: "Artist-owned coin",
  summary:
    "The rapper's wallet owns the launch. GroundCover provides the contract template and safety rules — it never keeps mint authority.",
} as const;

export type SafeguardKey = keyof typeof SAFEGUARD_LABELS;

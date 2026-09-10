import { z } from "zod";
import {
  ARTIST_ALLOCATION_MAX_PCT,
  FIXED_TOKEN_SUPPLY,
  LAUNCH_PARTNER_MAX_PCT,
} from "@/lib/launch/constants";

const SOLANA_BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export const solanaAddressSchema = z
  .string()
  .trim()
  .regex(SOLANA_BASE58, "Invalid Solana address");

export const feedTabSchema = z.enum(["trending", "new", "gainers"]);

export const searchQuerySchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[a-zA-Z0-9\s._-]+$/, "Invalid search query");

export const quoteQuerySchema = z.object({
  inputMint: solanaAddressSchema,
  outputMint: solanaAddressSchema,
  amount: z.string().regex(/^\d+$/, "Amount must be a positive integer string"),
  slippageBps: z.coerce.number().int().min(1).max(5000).default(100),
});

export const swapBodySchema = z.object({
  quoteResponse: z
    .object({
      inputMint: solanaAddressSchema,
      outputMint: solanaAddressSchema,
      inAmount: z.string().regex(/^\d+$/),
      outAmount: z.string().regex(/^\d+$/),
      priceImpactPct: z.number().finite(),
      routePlan: z.array(z.unknown()),
    })
    .passthrough(),
  userPublicKey: solanaAddressSchema,
});

export const launchConfigSchema = z.object({
  name: z.string().trim().min(1).max(64),
  symbol: z.string().trim().min(1).max(10),
  description: z.string().trim().max(500).default(""),
  imageUrl: z.string().trim().max(512).default(""),
  totalSupply: z.literal(FIXED_TOKEN_SUPPLY),
  devAllocationPct: z.number().min(1).max(ARTIST_ALLOCATION_MAX_PCT),
  vestingCliffDays: z.number().int().min(0).max(365),
  vestingDurationDays: z.number().int().min(1).max(730),
  minLiquiditySol: z.number().min(1).max(1000),
  maxWalletPct: z.number().min(0.5).max(5),
  launchPeriodHours: z.number().int().min(1).max(72),
  premiereEnabled: z.boolean().optional(),
  premiereDelayHours: z.number().int().min(1).max(168).optional(),
});

export const launchPartnerSchema = z.object({
  displayName: z.string().trim().min(1).max(64),
  wallet: solanaAddressSchema,
  allocationPct: z.number().min(1).max(LAUNCH_PARTNER_MAX_PCT),
  vestingCliffDays: z.number().int().min(0).max(365),
  vestingDurationDays: z.number().int().min(1).max(730),
});

export const affiliatedWalletSchema = z.object({
  label: z.string().trim().min(1).max(48),
  wallet: solanaAddressSchema,
  holdCapPct: z.number().min(0).max(5),
});

export const registerLaunchSchema = z.object({
  id: z.string().uuid(),
  mint: solanaAddressSchema,
  poolAddress: solanaAddressSchema.optional(),
  creator: solanaAddressSchema,
  artistWallet: solanaAddressSchema,
  ownershipModel: z.literal("artist"),
  status: z.enum(["minted", "pending_liquidity", "verified"]),
  config: launchConfigSchema,
  safeguards: z.object({
    fixedSupply: z.literal(true),
    devAllocation: z.literal(true),
    vesting: z.literal(true),
    minLiquidity: z.literal(true),
    maxWallet: z.literal(true),
  }),
  vesting: z.object({
    totalAmount: z.number().int().positive(),
    cliffDays: z.number().int().min(0),
    durationDays: z.number().int().positive(),
    startTimestamp: z.number().int().positive(),
  }),
  vestingAccount: solanaAddressSchema,
  liquiditySol: z.number().min(1),
  launchEndsAt: z.number().int().positive(),
  mintAuthorityRevoked: z.literal(true),
  onChainVerified: z.boolean(),
  lpLockVerified: z.boolean(),
  lpLockUnlockAt: z.number().int().positive().optional(),
  launchPartner: launchPartnerSchema.nullable().optional(),
  affiliatedWallets: z.array(affiliatedWalletSchema).max(10).default([]),
  affiliatedDisclosureAt: z.number().int().positive(),
  premiereAt: z.number().int().positive().optional(),
  premiereEnabled: z.boolean().optional(),
  createdAt: z.number().int().positive(),
  predecessorMint: solanaAddressSchema.optional(),
});

export const patchLaunchSchema = z
  .object({
    mint: solanaAddressSchema,
    poolAddress: solanaAddressSchema.optional(),
    liquiditySol: z.number().min(0).optional(),
    lpLockVerified: z.boolean().optional(),
    lpLockUnlockAt: z.number().int().positive().optional(),
    status: z.enum(["minted", "pending_liquidity", "verified"]).optional(),
    launchPartner: launchPartnerSchema.nullable().optional(),
  })
  .strict();


export function sanitizeMintParam(value: string | null): string | null {
  const parsed = solanaAddressSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

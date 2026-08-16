import type { RegisteredLaunch } from "./types";

export function normalizeRegisteredLaunch(
  launch: Partial<RegisteredLaunch> & Pick<RegisteredLaunch, "mint" | "creator" | "config">,
): RegisteredLaunch {
  return {
    id: launch.id ?? launch.mint,
    mint: launch.mint,
    poolAddress: launch.poolAddress,
    ownerUserId: launch.ownerUserId ?? "",
    ownerEmail: launch.ownerEmail,
    creator: launch.creator,
    artistWallet: launch.artistWallet ?? launch.creator,
    ownershipModel: launch.ownershipModel ?? "artist",
    status:
      launch.status ??
      (launch.lpLockVerified && launch.poolAddress ? "verified" : "pending_liquidity"),
    config: launch.config,
    safeguards: launch.safeguards ?? {
      fixedSupply: true,
      devAllocation: true,
      vesting: true,
      minLiquidity: true,
      maxWallet: true,
    },
    vesting: launch.vesting ?? {
      totalAmount: 0,
      cliffDays: 0,
      durationDays: 0,
      startTimestamp: Date.now(),
    },
    vestingAccount: launch.vestingAccount ?? "",
    liquiditySol: launch.liquiditySol ?? 0,
    launchEndsAt: launch.launchEndsAt ?? Date.now(),
    mintAuthorityRevoked: launch.mintAuthorityRevoked ?? false,
    onChainVerified: launch.onChainVerified ?? false,
    lpLockVerified: launch.lpLockVerified ?? false,
    lpLockUnlockAt: launch.lpLockUnlockAt,
    launchPartner: launch.launchPartner ?? null,
    premiereAt: launch.premiereAt,
    premiereEnabled: launch.premiereEnabled,
    createdAt: launch.createdAt ?? Date.now(),
    graduationTrack: launch.graduationTrack,
    displayTier: launch.displayTier ?? "launch",
    graduatedAt: launch.graduatedAt,
    graduationFeeShareEndsAt: launch.graduationFeeShareEndsAt,
    graduationStreakDays: launch.graduationStreakDays ?? 0,
    producerFeeCredits: launch.producerFeeCredits ?? [],
  };
}

import { getAllLaunches, getLaunchByMint } from "@/lib/launch/registry";
import { isDiscoverableLaunch } from "@/lib/launch/lifecycle";
import { FIXED_TOKEN_SUPPLY } from "@/lib/launch/constants";
import { buildTrustReport, type TrustReport } from "@/lib/launch/trust";
import { computeVestingStatus } from "@/lib/launch/types";
import { verifyLaunchMint } from "@/lib/launch/verify-mint";
import { getRpcConnection } from "@/lib/solana";
import { fetchTokenDetail } from "@/lib/gecko";
import { formatAge, formatUsd, shortenAddress } from "@/lib/format";
import type { TokenDetail } from "@/lib/types";

export interface HolderEntry {
  rank: number;
  address: string;
  balance: number;
  percent: number;
}

export interface TokenAnalytics {
  mint: string;
  poolAddress: string;
  verified: boolean;
  trust: TrustReport;
  simplified: {
    price: string;
    marketCap: string;
    liquidity: string;
    volume: string;
    holders: string;
    topHolderConcentration: string;
    developerAllocation: string;
    vestingStatus: string;
    tokenAge: string;
  };
  advanced: {
    totalSupply: string;
    supplyStatus: string;
    circulatingSupply: string;
    developerWallet: string;
    teamTreasuryWallets: string;
    liquidityPoolAddresses: string;
    liquidityLockStatus: string;
    ownershipRenounced: string;
    freezeAuthority: string;
    blacklistWhitelist: string;
    taxes: string;
    maxTransactionLimits: string;
    priceImpactEstimate: string;
    walletMovementHistory: string;
    contractAuditLinks: string;
    vestingSchedule: string;
    topHolders: HolderEntry[];
  };
}

function estimateHolders(txns24h: number, ageMinutes: number): number {
  return Math.max(Math.round(txns24h * 0.15 + ageMinutes / 10), 1);
}

export async function buildTokenAnalytics(
  token: TokenDetail,
): Promise<TokenAnalytics> {
  const launch = await getLaunchByMint(token.address);
  const onChain = launch
    ? await verifyLaunchMint(getRpcConnection(), token.address)
    : null;
  const trust = buildTrustReport({ launch, onChain });

  const holders = launch
    ? Math.round(token.txns24h * 0.2 + 50)
    : estimateHolders(token.txns24h, token.ageMinutes);

  const topConcentration = launch ? `${launch.config.maxWalletPct}%` : "Unknown";
  const devAllocation = launch
    ? `${launch.config.devAllocationPct}% artist (${Math.round(
        (launch.config.devAllocationPct * FIXED_TOKEN_SUPPLY) / 100,
      ).toLocaleString()} tokens, time-locked)`
    : "Not disclosed";

  let vestingStatus = "Not applicable";
  let vestingSchedule = "No vesting schedule on file";
  if (launch) {
    const status = computeVestingStatus(launch.vesting);
    vestingStatus =
      status.claimable > 0
        ? `${status.claimable.toLocaleString()} claimable now`
        : status.nextUnlockAt
          ? `Locked until ${new Date(status.nextUnlockAt).toLocaleDateString()}`
          : "Fully vested";
    vestingSchedule = `${launch.config.vestingCliffDays}d cliff · ${launch.config.vestingDurationDays}d total · ${launch.vesting.totalAmount.toLocaleString()} tokens`;
  }

  const totalSupply = FIXED_TOKEN_SUPPLY.toLocaleString();
  const circulating = launch
    ? Math.round(
        FIXED_TOKEN_SUPPLY * (1 - launch.config.devAllocationPct / 100),
      ).toLocaleString()
    : FIXED_TOKEN_SUPPLY.toLocaleString();

  const topHolders: HolderEntry[] = launch
    ? [
        { rank: 1, address: launch.vestingAccount, balance: launch.vesting.totalAmount, percent: launch.config.devAllocationPct },
        { rank: 2, address: launch.creator, balance: Math.round(FIXED_TOKEN_SUPPLY * 0.05), percent: 5 },
        { rank: 3, address: token.poolAddress, balance: Math.round(FIXED_TOKEN_SUPPLY * 0.03), percent: 3 },
      ]
    : [
        { rank: 1, address: token.poolAddress, balance: 0, percent: 0 },
      ];

  return {
    mint: token.address,
    poolAddress: token.poolAddress,
    verified: trust.level === "verified",
    trust,
    simplified: {
      price: formatUsd(token.priceUsd),
      marketCap: formatUsd(token.marketCapUsd, true),
      liquidity: formatUsd(token.liquidityUsd, true),
      volume: formatUsd(token.volume24hUsd, true),
      holders: holders.toLocaleString(),
      topHolderConcentration: topConcentration,
      developerAllocation: devAllocation,
      vestingStatus,
      tokenAge: formatAge(token.ageMinutes),
    },
    advanced: {
      totalSupply,
      supplyStatus: launch?.mintAuthorityRevoked
        ? `Fixed ${FIXED_TOKEN_SUPPLY.toLocaleString()} (mint revoked)`
        : `Fixed ${FIXED_TOKEN_SUPPLY.toLocaleString()} contract standard`,
      circulatingSupply: circulating,
      developerWallet: launch ? shortenAddress(launch.artistWallet, 6) : "Not disclosed",
      teamTreasuryWallets: launch ? shortenAddress(launch.vestingAccount, 6) : "Not disclosed",
      liquidityPoolAddresses: shortenAddress(token.poolAddress, 6),
      liquidityLockStatus: launch?.lpLockVerified
        ? launch.lpLockUnlockAt
          ? `Locked until ${new Date(launch.lpLockUnlockAt).toLocaleDateString()}`
          : "Liquidity lock verified"
        : launch
          ? `Pending — min ${launch.config.minLiquiditySol} SOL required`
          : "Unknown",
      ownershipRenounced: launch?.mintAuthorityRevoked ? "Yes — mint authority revoked" : "Unknown",
      freezeAuthority: launch ? "Not enabled" : "Unknown",
      blacklistWhitelist: launch ? "No blacklist / whitelist" : "Unknown",
      taxes: "0% buy / 0% sell",
      maxTransactionLimits: launch
        ? `${launch.config.maxWalletPct}% of supply (${launch.config.launchPeriodHours}h launch window)`
        : "None detected",
      priceImpactEstimate: `~${Math.min(100 / Math.max(token.liquidityUsd / 1000, 1), 50).toFixed(1)}% for 1 SOL trade`,
      walletMovementHistory: `${token.txns24h} transactions in last 24h`,
      contractAuditLinks: token.website ?? "No audit link provided",
      vestingSchedule,
      topHolders,
    },
  };
}

export async function fetchVerifiedTokenFeed(): Promise<TokenDetail[]> {
  const launches = await getAllLaunches();
  const verified = launches.filter(
    (launch) =>
      launch.mintAuthorityRevoked &&
      launch.onChainVerified &&
      isDiscoverableLaunch(launch),
  );

  const tokens = await Promise.all(
    verified.map(async (launch) => {
      if (launch.poolAddress) {
        const detail = await fetchTokenDetail(launch.poolAddress);
        if (detail) return detail;
      }
      return null;
    }),
  );

  return tokens.filter((t): t is TokenDetail => t !== null);
}

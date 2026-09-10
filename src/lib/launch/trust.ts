import { FAN_GUARDRAIL_POLICY } from "./fan-guardrails";
import { FIXED_TOKEN_SUPPLY, LAUNCH_PARTNER_ROLE } from "./constants";
import type { OnChainMintVerification } from "./verify-mint";
import type { LaunchPartner, RegisteredLaunch } from "./types";
import {
  computeVestingStatus,
  isLaunchPeriodActive,
  partnerAllocationAmount,
} from "./types";
import { shortenAddress } from "@/lib/format";

export type TrustLevel = "verified" | "caution" | "unverified";

export interface TrustCheck {
  label: string;
  status: "pass" | "warn" | "pending" | "fail";
  detail: string;
}

export interface TrustLaunchPartner {
  displayName: string;
  wallet: string;
  walletShort: string;
  allocationPct: number;
  allocationTokens: number;
  vestingLabel: string;
  role: string;
  advisoryOnly: true;
  noAdminPowers: true;
}

export interface TrustReport {
  level: TrustLevel;
  headline: string;
  summary: string;
  ownershipNote: string;
  launchPartner: TrustLaunchPartner | null;
  checks: TrustCheck[];
}

const OWNERSHIP_NOTE =
  "The artist wallet owns the coin brand and launch. GroundCover does not hold mint authority. Optional launch partners advise on strategy only — they never receive admin keys.";

function buildLaunchPartnerView(partner: LaunchPartner): TrustLaunchPartner {
  const tokens = partnerAllocationAmount(partner);
  return {
    displayName: partner.displayName,
    wallet: partner.wallet,
    walletShort: shortenAddress(partner.wallet, 6),
    allocationPct: partner.allocationPct,
    allocationTokens: tokens,
    vestingLabel: `${partner.vestingCliffDays}d cliff · ${partner.vestingDurationDays}d vesting`,
    role: LAUNCH_PARTNER_ROLE.title,
    advisoryOnly: true,
    noAdminPowers: true,
  };
}

export function buildTrustReport(params: {
  launch: RegisteredLaunch | null;
  onChain?: OnChainMintVerification | null;
}): TrustReport {
  const { launch, onChain } = params;

  if (!launch) {
    return {
      level: "unverified",
      headline: "Not a GroundCover artist launch",
      summary:
        "This token was not launched through GroundCover safeguards. Treat it as high risk — only trade what you can afford to lose.",
      ownershipNote:
        "GroundCover cannot confirm who controls this token or whether supply is fixed.",
      launchPartner: null,
      checks: [
        {
          label: "Platform launch",
          status: "fail",
          detail: "No verified GroundCover launch record.",
        },
        {
          label: "Fixed 1B supply",
          status: "warn",
          detail: "Not verified on this platform.",
        },
        {
          label: "Liquidity lock",
          status: "warn",
          detail: "Unknown — confirm on-chain before buying.",
        },
      ],
    };
  }

  const launchPartner = launch.launchPartner
    ? buildLaunchPartnerView(launch.launchPartner)
    : null;

  const checks: TrustCheck[] = [
    {
      label: "Artist-owned launch",
      status: "pass",
      detail: "Mint and launch are tied to the artist wallet, not the platform.",
    },
    {
      label: "Fixed 1B supply",
      status:
        onChain?.verified || launch.mintAuthorityRevoked ? "pass" : "pending",
      detail: onChain?.verified
        ? `${FIXED_TOKEN_SUPPLY.toLocaleString()} tokens — mint authority revoked on-chain.`
        : launch.mintAuthorityRevoked
          ? "Registered as fixed supply — awaiting on-chain confirmation."
          : "Could not confirm on-chain.",
    },
    {
      label: "No freeze authority",
      status: onChain?.freezeDisabled
        ? "pass"
        : onChain
          ? "fail"
          : "pending",
      detail: onChain?.freezeDisabled
        ? "Wallets cannot be frozen by a hidden admin key."
        : "Freeze authority status unconfirmed.",
    },
    {
      label: "Artist allocation capped",
      status: launch.safeguards.devAllocation ? "pass" : "fail",
      detail: `${launch.config.devAllocationPct}% max artist allocation (${Math.floor(
        (FIXED_TOKEN_SUPPLY * launch.config.devAllocationPct) / 100,
      ).toLocaleString()} tokens).`,
    },
    {
      label: "Artist tokens time-locked",
      status: launch.safeguards.vesting ? "pass" : "fail",
      detail: `${launch.config.vestingCliffDays}d cliff · ${launch.config.vestingDurationDays}d vesting schedule.`,
    },
  ];

  const affiliated = launch.affiliatedWallets ?? [];
  if (affiliated.length > 0) {
    const combinedCap = affiliated.reduce((sum, entry) => sum + entry.holdCapPct, 0);
    checks.push({
      label: "Affiliated wallets disclosed",
      status: launch.affiliatedDisclosureAt ? "pass" : "warn",
      detail: `${affiliated.length} wallet(s) · combined cap ${combinedCap}% · sell-locked ${FAN_GUARDRAIL_POLICY.affiliatedSellLockDays}d`,
    });
  } else if (launch.affiliatedDisclosureAt) {
    checks.push({
      label: "Affiliated wallets",
      status: "pass",
      detail: "Creator declared no undisclosed mod/friend wallets at launch.",
    });
  }

  if (launchPartner) {
    checks.push({
      label: "Launch partner disclosed",
      status: "pass",
      detail: `${launchPartner.displayName} · ${launchPartner.allocationPct}% (${launchPartner.allocationTokens.toLocaleString()} tokens) · ${launchPartner.vestingLabel}.`,
    });
    checks.push({
      label: "Partner has no admin powers",
      status: "pass",
      detail: "Advisory role only — cannot mint, freeze wallets, or control liquidity.",
    });
  }

  checks.push(
    {
      label: "Launch buy limits",
      status: launch.safeguards.maxWallet ? "pass" : "warn",
      detail: `${launch.config.maxWalletPct}% max wallet for first ${launch.config.launchPeriodHours}h.`,
    },
    {
      label: "Minimum liquidity",
      status: launch.poolAddress ? "pass" : "pending",
      detail: launch.poolAddress
        ? `Pool linked · ${launch.liquiditySol} SOL committed at launch.`
        : `Requires at least ${launch.config.minLiquiditySol} SOL — add liquidity to complete launch.`,
    },
    {
      label: "Liquidity lock",
      status: launch.lpLockVerified ? "pass" : "pending",
      detail: launch.lpLockVerified
        ? "Liquidity lock attested — rug pull via LP removal is mitigated."
        : "Lock proof pending — do not treat as fully verified until LP is locked.",
    },
  );

  const vesting = computeVestingStatus(launch.vesting);
  if (vesting.claimable === 0 && vesting.nextUnlockAt) {
    checks.push({
      label: "Artist dump protection",
      status: "pass",
      detail: `Artist allocation locked until ${new Date(vesting.nextUnlockAt).toLocaleDateString()}.`,
    });
  }

  const failCount = checks.filter((check) => check.status === "fail").length;
  const pendingCount = checks.filter((check) => check.status === "pending").length;
  const onChainOk = onChain?.verified ?? launch.mintAuthorityRevoked;

  let level: TrustLevel = "caution";
  if (
    onChainOk &&
    launch.poolAddress &&
    launch.lpLockVerified &&
    failCount === 0 &&
    pendingCount === 0
  ) {
    level = "verified";
  } else if (failCount > 0) {
    level = "unverified";
  }

  const headline =
    level === "verified"
      ? "Verified artist launch"
      : level === "caution"
        ? "Artist launch — completing safeguards"
        : "High risk — safeguards missing";

  const summary =
    level === "verified"
      ? launchPartner
        ? "Artist-owned coin with disclosed launch partner, fixed supply, and liquidity protections."
        : "This coin uses GroundCover's artist-first contract: fixed supply, locked artist tokens, and liquidity protections."
      : level === "caution"
        ? isLaunchPeriodActive(launch)
          ? "Launch is live but some protections are still being finalized. Review the checklist before buying."
          : "Some safeguards are still pending. Only buy if you understand the remaining risks."
        : "Critical safeguards failed or could not be verified. Not recommended for mainstream fans.";

  return {
    level,
    headline,
    summary,
    ownershipNote: OWNERSHIP_NOTE,
    launchPartner,
    checks,
  };
}

import type { Connection } from "@solana/web3.js";
import { findPrimaryFunders } from "@/lib/holders/funding-source";
import { shortenAddress } from "@/lib/format";

export type ClusterSeverity = "none" | "caution" | "warning";

export interface HolderClusterGroup {
  funderWallet: string;
  funderShort: string;
  walletCount: number;
  combinedPercent: number;
  wallets: string[];
  /** True when token balances in the cluster are within 15% of each other. */
  similarHoldings: boolean;
}

export interface HolderClusterReport {
  severity: ClusterSeverity;
  headline: string;
  detail: string;
  top10WalletCount: number;
  top10UniqueOwners: number;
  top10CombinedPercent: number;
  clusters: HolderClusterGroup[];
  analyzedAt: number;
}

export interface HolderForClusterAnalysis {
  ownerWallet: string;
  percent: number;
  balance: number;
}

const SIMILAR_HOLDING_TOLERANCE = 0.15;
const LP_LIKELY_PERCENT = 15;

function balancesAreSimilar(balances: number[]): boolean {
  if (balances.length < 2) return false;
  const max = Math.max(...balances);
  const min = Math.min(...balances);
  if (max <= 0) return false;
  return (max - min) / max <= SIMILAR_HOLDING_TOLERANCE;
}

function buildClusterGroups(
  holders: HolderForClusterAnalysis[],
  funderByWallet: Map<string, string | null>,
): HolderClusterGroup[] {
  const byFunder = new Map<string, HolderForClusterAnalysis[]>();

  for (const holder of holders) {
    const funder = funderByWallet.get(holder.ownerWallet);
    if (!funder) continue;
    const group = byFunder.get(funder) ?? [];
    group.push(holder);
    byFunder.set(funder, group);
  }

  return [...byFunder.entries()]
    .filter(([, group]) => group.length >= 2)
    .map(([funderWallet, group]) => ({
      funderWallet,
      funderShort: shortenAddress(funderWallet, 4),
      walletCount: group.length,
      combinedPercent: group.reduce((sum, entry) => sum + entry.percent, 0),
      wallets: group.map((entry) => entry.ownerWallet),
      similarHoldings: balancesAreSimilar(group.map((entry) => entry.balance)),
    }))
    .sort((a, b) => b.combinedPercent - a.combinedPercent);
}

export function analyzeHolderClustersFromFunders(
  holders: HolderForClusterAnalysis[],
  funderByWallet: Map<string, string | null>,
): HolderClusterReport {
  const top10 = holders
    .filter((holder) => holder.percent < LP_LIKELY_PERCENT)
    .slice(0, 10);

  const top10CombinedPercent = top10.reduce((sum, holder) => sum + holder.percent, 0);
  const top10UniqueOwners = new Set(top10.map((holder) => holder.ownerWallet)).size;
  const clusters = buildClusterGroups(top10, funderByWallet);

  const largestCluster = clusters[0];
  const similarCluster = clusters.find((cluster) => cluster.similarHoldings);

  if (largestCluster && largestCluster.walletCount >= 3 && largestCluster.similarHoldings) {
    return {
      severity: "warning",
      headline: "Possible multi-wallet cluster",
      detail: `Top holders include ${largestCluster.walletCount} wallets funded from the same address (${largestCluster.funderShort}) with similar-sized bags (~${largestCluster.combinedPercent.toFixed(1)}% combined). One person may control multiple top spots — be careful before sizing up.`,
      top10WalletCount: top10.length,
      top10UniqueOwners,
      top10CombinedPercent,
      clusters,
      analyzedAt: Date.now(),
    };
  }

  if (largestCluster && largestCluster.walletCount >= 2) {
    const similarNote = largestCluster.similarHoldings ? " with similar holdings" : "";
    return {
      severity: "caution",
      headline: "Shared funder across top holders",
      detail: `${largestCluster.walletCount} top holders were funded from the same SOL address (${largestCluster.funderShort})${similarNote}. That can be normal (exchange withdrawals) or someone splitting wallets — check before you ape.`,
      top10WalletCount: top10.length,
      top10UniqueOwners,
      top10CombinedPercent,
      clusters,
      analyzedAt: Date.now(),
    };
  }

  if (top10.length >= 6 && top10UniqueOwners <= 4 && top10CombinedPercent >= 25) {
    return {
      severity: "caution",
      headline: "Top holders look concentrated",
      detail: `Only ${top10UniqueOwners} unique wallets hold ~${top10CombinedPercent.toFixed(1)}% among the top ${top10.length} spots. Charts can move fast if a few wallets sell together.`,
      top10WalletCount: top10.length,
      top10UniqueOwners,
      top10CombinedPercent,
      clusters,
      analyzedAt: Date.now(),
    };
  }

  return {
    severity: "none",
    headline: "No multi-wallet red flags",
    detail: "We didn't detect obvious same-funder clusters among top holders. This isn't a guarantee — always size responsibly.",
    top10WalletCount: top10.length,
    top10UniqueOwners,
    top10CombinedPercent,
    clusters,
    analyzedAt: Date.now(),
  };
}

export async function analyzeHolderClusters(
  connection: Connection,
  holders: HolderForClusterAnalysis[],
): Promise<HolderClusterReport> {
  const top10 = holders
    .filter((holder) => holder.percent < LP_LIKELY_PERCENT)
    .slice(0, 10);
  const wallets = top10.map((holder) => holder.ownerWallet);
  const funderByWallet = await findPrimaryFunders(connection, wallets, 3);
  return analyzeHolderClustersFromFunders(holders, funderByWallet);
}

/** Demo scenario: snipers + bundlers share one funder wallet. */
export function analyzeDemoHolderClusters(holders: HolderForClusterAnalysis[]): HolderClusterReport {
  const demoFunder = "Fund111111111111111111111111111111111111111";
  const multiWalletAddresses = new Set([
    "Snip2222222222222222222222222222222222222",
    "Bund3333333333333333333333333333333333333",
    "Snip888888888888888888888888888888888888888",
    "Bund000000000000000000000000000000000000000",
  ]);

  const funderByWallet = new Map<string, string | null>();
  for (const holder of holders) {
    funderByWallet.set(
      holder.ownerWallet,
      multiWalletAddresses.has(holder.ownerWallet) ? demoFunder : null,
    );
  }

  return analyzeHolderClustersFromFunders(holders, funderByWallet);
}

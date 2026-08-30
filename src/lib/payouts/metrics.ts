import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { getPlatformFeeLedgerSummary } from "@/lib/launch/graduation-fee-ledger";
import { getPlatformEarnings, type PlatformEarnings } from "@/lib/payouts/earnings";

export interface AdminPlatformMetrics {
  earnings: PlatformEarnings;
  ledger: Awaited<ReturnType<typeof getPlatformFeeLedgerSummary>>;
  estimatedNetSol: number | null;
  estimatedNetUsd: number | null;
}

export async function getAdminPlatformMetrics(): Promise<AdminPlatformMetrics> {
  const [earnings, ledger] = await Promise.all([getPlatformEarnings(), getPlatformFeeLedgerSummary()]);

  const unpaidArtistSol = ledger.unpaidArtistShareLamports / LAMPORTS_PER_SOL;
  const estimatedNetSol =
    earnings.solBalance != null ? Math.max(0, earnings.solBalance - unpaidArtistSol) : null;
  const estimatedNetUsd =
    estimatedNetSol != null && earnings.solUsdPrice != null
      ? estimatedNetSol * earnings.solUsdPrice
      : null;

  return {
    earnings,
    ledger,
    estimatedNetSol,
    estimatedNetUsd,
  };
}

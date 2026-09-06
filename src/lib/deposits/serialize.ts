import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import type { Deposit, DepositPublicView } from "@/lib/deposits/types";
import { solscanTxUrl } from "@/lib/deposits/fulfill";

export function toDepositPublicView(deposit: Deposit): DepositPublicView {
  return {
    id: deposit.id,
    walletAddress: deposit.walletAddress,
    amountUsdCents: deposit.amountUsdCents,
    feeUsdCents: deposit.feeUsdCents,
    totalUsdCents: deposit.totalUsdCents,
    amountSol: deposit.amountSolLamports / LAMPORTS_PER_SOL,
    solUsdRate: deposit.solUsdRate,
    status: deposit.status,
    txSignature: deposit.txSignature,
    failureReason: deposit.failureReason,
    explorerUrl: deposit.txSignature ? solscanTxUrl(deposit.txSignature) : null,
    createdAt: deposit.createdAt,
    paidAt: deposit.paidAt,
    completedAt: deposit.completedAt,
  };
}

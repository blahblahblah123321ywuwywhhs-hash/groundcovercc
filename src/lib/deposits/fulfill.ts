import "server-only";

import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { getDepositById, updateDeposit } from "@/lib/deposits/store";
import { isTreasuryConfigured } from "@/lib/treasury/wallet";
import { sendSolFromTreasury } from "@/lib/treasury/transfer";

export async function fulfillDeposit(depositId: string): Promise<void> {
  const deposit = await getDepositById(depositId);
  if (!deposit) {
    throw new Error("Deposit not found.");
  }

  if (deposit.status === "completed") return;
  if (deposit.status === "refunded") {
    throw new Error("Deposit was refunded.");
  }

  if (!isTreasuryConfigured()) {
    await updateDeposit(depositId, {
      status: "failed",
      failureReason:
        "Treasury wallet is not configured. Add TREASURY_WALLET_SECRET and fund the wallet.",
    });
    throw new Error("Treasury wallet is not configured.");
  }

  await updateDeposit(depositId, { status: "fulfilling", failureReason: null });

  try {
    const signature = await sendSolFromTreasury(
      deposit.walletAddress,
      deposit.amountSolLamports,
    );
    await updateDeposit(depositId, {
      status: "completed",
      txSignature: signature,
      completedAt: Date.now(),
      failureReason: null,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not send SOL from treasury.";
    await updateDeposit(depositId, {
      status: "failed",
      failureReason: message,
    });
    throw error;
  }
}

export function lamportsToSolString(lamports: number): string {
  return (lamports / LAMPORTS_PER_SOL).toFixed(6);
}

export function solscanTxUrl(signature: string): string {
  return `https://solscan.io/tx/${signature}`;
}

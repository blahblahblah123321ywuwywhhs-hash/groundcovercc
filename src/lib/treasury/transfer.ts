import "server-only";

import {
  Connection,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import { getTreasuryKeypair } from "@/lib/treasury/wallet";

function getServerRpcUrl(): string {
  const url = process.env.RPC_URL?.trim() || process.env.NEXT_PUBLIC_RPC_URL?.trim();
  if (!url) {
    throw new Error("RPC_URL is not configured.");
  }
  return url;
}

export function getTreasuryConnection(): Connection {
  return new Connection(getServerRpcUrl(), "confirmed");
}

export async function getTreasuryBalanceLamports(): Promise<number> {
  const connection = getTreasuryConnection();
  return connection.getBalance(getTreasuryKeypair().publicKey);
}

export async function sendSolFromTreasury(
  destination: string,
  lamports: number,
): Promise<string> {
  if (lamports <= 0) {
    throw new Error("Transfer amount must be positive.");
  }

  const connection = getTreasuryConnection();
  const treasury = getTreasuryKeypair();
  const destinationKey = new PublicKey(destination);

  const balance = await connection.getBalance(treasury.publicKey);
  const minReserve = Math.floor(0.01 * LAMPORTS_PER_SOL);
  if (balance < lamports + minReserve) {
    throw new Error(
      `Treasury balance too low (${(balance / LAMPORTS_PER_SOL).toFixed(4)} SOL).`,
    );
  }

  const transaction = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: treasury.publicKey,
      toPubkey: destinationKey,
      lamports,
    }),
  );

  return sendAndConfirmTransaction(connection, transaction, [treasury], {
    commitment: "confirmed",
  });
}

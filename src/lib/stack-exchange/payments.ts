import {
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
  type Connection,
} from "@solana/web3.js";

export async function buildSolTransferTransaction(params: {
  connection: Connection;
  sender: PublicKey;
  recipient: PublicKey;
  solAmount: number;
}): Promise<Transaction> {
  const lamports = Math.round(params.solAmount * LAMPORTS_PER_SOL);
  if (lamports <= 0) throw new Error("SOL amount must be greater than zero.");

  const transaction = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: params.sender,
      toPubkey: params.recipient,
      lamports,
    }),
  );

  const { blockhash, lastValidBlockHeight } = await params.connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;
  transaction.lastValidBlockHeight = lastValidBlockHeight;
  transaction.feePayer = params.sender;

  return transaction;
}

export async function verifySolPayment(params: {
  connection: Connection;
  signature: string;
  expectedFrom: string;
  expectedTo: string;
  expectedSol: number;
  toleranceLamports?: number;
}): Promise<boolean> {
  const tx = await params.connection.getTransaction(params.signature, {
    commitment: "confirmed",
    maxSupportedTransactionVersion: 0,
  });

  if (!tx?.meta || tx.meta.err) return false;

  const from = new PublicKey(params.expectedFrom);
  const to = new PublicKey(params.expectedTo);
  const expectedLamports = Math.round(params.expectedSol * LAMPORTS_PER_SOL);
  const tolerance = params.toleranceLamports ?? 10_000;

  const accountKeys = tx.transaction.message.getAccountKeys().staticAccountKeys;
  const fromIndex = accountKeys.findIndex((key) => key.equals(from));
  const toIndex = accountKeys.findIndex((key) => key.equals(to));
  if (fromIndex < 0 || toIndex < 0) return false;

  const sent = (tx.meta.preBalances[fromIndex] ?? 0) - (tx.meta.postBalances[fromIndex] ?? 0);
  const received = (tx.meta.postBalances[toIndex] ?? 0) - (tx.meta.preBalances[toIndex] ?? 0);

  if (Math.abs(sent - expectedLamports) > tolerance) return false;
  if (Math.abs(received - expectedLamports) > tolerance) return false;

  return true;
}

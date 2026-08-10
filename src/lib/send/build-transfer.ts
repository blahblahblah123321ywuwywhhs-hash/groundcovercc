import {
  createAssociatedTokenAccountInstruction,
  createTransferInstruction,
  getAccount,
  getAssociatedTokenAddress,
} from "@solana/spl-token";
import { Connection, PublicKey, Transaction } from "@solana/web3.js";

export async function buildTokenTransferTransaction(params: {
  connection: Connection;
  mint: PublicKey;
  sender: PublicKey;
  recipient: PublicKey;
  amount: bigint;
}): Promise<Transaction> {
  const { connection, mint, sender, recipient, amount } = params;

  const senderAta = await getAssociatedTokenAddress(mint, sender);
  const recipientAta = await getAssociatedTokenAddress(mint, recipient);

  const transaction = new Transaction();

  try {
    await getAccount(connection, recipientAta);
  } catch {
    transaction.add(
      createAssociatedTokenAccountInstruction(sender, recipientAta, recipient, mint),
    );
  }

  transaction.add(
    createTransferInstruction(senderAta, recipientAta, sender, amount),
  );

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;
  transaction.lastValidBlockHeight = lastValidBlockHeight;
  transaction.feePayer = sender;

  return transaction;
}

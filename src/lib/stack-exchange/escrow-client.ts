import { getMint } from "@solana/spl-token";
import { Connection, PublicKey, Transaction } from "@solana/web3.js";
import { uiAmountToRaw } from "@/lib/stack-exchange/amounts";
import { buildTokenTransferTransaction } from "@/lib/send/build-transfer";

export async function buildEscrowDepositTransaction(params: {
  connection: Connection;
  mint: PublicKey;
  seller: PublicKey;
  escrowWallet: PublicKey;
  tokenAmount: string;
}): Promise<Transaction> {
  const decimals = (await getMint(params.connection, params.mint)).decimals;
  const rawAmount = uiAmountToRaw(params.tokenAmount, decimals);

  return buildTokenTransferTransaction({
    connection: params.connection,
    mint: params.mint,
    sender: params.seller,
    recipient: params.escrowWallet,
    amount: rawAmount,
  });
}

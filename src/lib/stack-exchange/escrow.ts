import {
  createAssociatedTokenAccountInstruction,
  createTransferInstruction,
  getAccount,
  getAssociatedTokenAddress,
  getMint,
} from "@solana/spl-token";
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";
import type { StackListing } from "@/lib/launch/stack-exchange-store";
import { getStackExchangeEscrowKeypair } from "@/lib/stack-exchange/escrow-config";
import { uiAmountToRaw } from "@/lib/stack-exchange/amounts";
import { verifySolPayment } from "@/lib/stack-exchange/payments";

export async function verifyTokenDepositToEscrow(params: {
  connection: Connection;
  signature: string;
  mint: string;
  sellerWallet: string;
  tokenAmount: string;
}): Promise<boolean> {
  const escrow = getStackExchangeEscrowKeypair();
  if (!escrow) return false;

  const tx = await params.connection.getParsedTransaction(params.signature, {
    commitment: "confirmed",
    maxSupportedTransactionVersion: 0,
  });
  if (!tx?.meta || tx.meta.err) return false;

  const mint = new PublicKey(params.mint);
  const seller = new PublicKey(params.sellerWallet);
  const decimals = (await getMint(params.connection, mint)).decimals;
  const expectedRaw = uiAmountToRaw(params.tokenAmount, decimals);
  const escrowAta = await getAssociatedTokenAddress(mint, escrow.publicKey, true);
  const sellerAta = await getAssociatedTokenAddress(mint, seller);

  const checkInstruction = (instruction: unknown): boolean => {
    if (!instruction || typeof instruction !== "object") return false;
    const parsed = instruction as {
      program?: string;
      parsed?: { type?: string; info?: Record<string, unknown> };
    };
    if (parsed.program !== "spl-token") return false;
    const info = parsed.parsed?.info;
    if (!info) return false;
    if (parsed.parsed?.type !== "transfer" && parsed.parsed?.type !== "transferChecked") {
      return false;
    }

    const source = String(info.source ?? "");
    const destination = String(info.destination ?? "");
    const amountValue =
      info.tokenAmount && typeof info.tokenAmount === "object"
        ? String((info.tokenAmount as { amount?: string }).amount ?? "")
        : String(info.amount ?? "");

    if (source !== sellerAta.toBase58()) return false;
    if (destination !== escrowAta.toBase58()) return false;
    if (!amountValue) return false;

    return BigInt(amountValue) >= expectedRaw;
  };

  for (const instruction of tx.transaction.message.instructions) {
    if (checkInstruction(instruction)) return true;
  }

  for (const group of tx.meta.innerInstructions ?? []) {
    for (const instruction of group.instructions) {
      if (checkInstruction(instruction)) return true;
    }
  }

  return false;
}

export async function settleEscrowPurchase(params: {
  connection: Connection;
  listing: StackListing;
  buyerWallet: string;
  paymentSignature: string;
}): Promise<{ settlementSignature: string } | { error: string }> {
  const escrow = getStackExchangeEscrowKeypair();
  if (!escrow) return { error: "Stack Exchange escrow is not configured." };
  if (!params.listing.depositSignature) {
    return { error: "Listing tokens were never deposited to escrow." };
  }

  const paymentOk = await verifySolPayment({
    connection: params.connection,
    signature: params.paymentSignature,
    expectedFrom: params.buyerWallet,
    expectedTo: escrow.publicKey.toBase58(),
    expectedSol: params.listing.askPriceSol,
  });

  if (!paymentOk) {
    return { error: "Could not verify SOL payment to escrow." };
  }

  const mint = new PublicKey(params.listing.mint);
  const seller = new PublicKey(params.listing.sellerWallet);
  const buyer = new PublicKey(params.buyerWallet);
  const decimals = (await getMint(params.connection, mint)).decimals;
  const rawAmount = uiAmountToRaw(params.listing.tokenAmount, decimals);
  const escrowAta = await getAssociatedTokenAddress(mint, escrow.publicKey, true);
  const buyerAta = await getAssociatedTokenAddress(mint, buyer);

  const transaction = new Transaction();

  transaction.add(
    SystemProgram.transfer({
      fromPubkey: escrow.publicKey,
      toPubkey: seller,
      lamports: Math.round(params.listing.askPriceSol * LAMPORTS_PER_SOL),
    }),
  );

  try {
    await getAccount(params.connection, buyerAta);
  } catch {
    transaction.add(
      createAssociatedTokenAccountInstruction(escrow.publicKey, buyerAta, buyer, mint),
    );
  }

  transaction.add(
    createTransferInstruction(escrowAta, buyerAta, escrow.publicKey, rawAmount),
  );

  const { blockhash, lastValidBlockHeight } = await params.connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;
  transaction.lastValidBlockHeight = lastValidBlockHeight;
  transaction.feePayer = escrow.publicKey;
  transaction.sign(escrow);

  const settlementSignature = await params.connection.sendRawTransaction(
    transaction.serialize(),
    { skipPreflight: false },
  );
  await params.connection.confirmTransaction(settlementSignature, "confirmed");

  return { settlementSignature };
}

export async function refundEscrowListing(params: {
  connection: Connection;
  listing: StackListing;
}): Promise<{ refundSignature: string } | { error: string }> {
  const escrow = getStackExchangeEscrowKeypair();
  if (!escrow) return { error: "Stack Exchange escrow is not configured." };
  if (!params.listing.depositSignature) {
    return { error: "Nothing held in escrow for this listing." };
  }

  const mint = new PublicKey(params.listing.mint);
  const seller = new PublicKey(params.listing.sellerWallet);
  const decimals = (await getMint(params.connection, mint)).decimals;
  const rawAmount = uiAmountToRaw(params.listing.tokenAmount, decimals);
  const escrowAta = await getAssociatedTokenAddress(mint, escrow.publicKey, true);
  const sellerAta = await getAssociatedTokenAddress(mint, seller);

  const transaction = new Transaction().add(
    createTransferInstruction(escrowAta, sellerAta, escrow.publicKey, rawAmount),
  );

  const { blockhash, lastValidBlockHeight } = await params.connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;
  transaction.lastValidBlockHeight = lastValidBlockHeight;
  transaction.feePayer = escrow.publicKey;
  transaction.sign(escrow);

  const refundSignature = await params.connection.sendRawTransaction(
    transaction.serialize(),
    { skipPreflight: false },
  );
  await params.connection.confirmTransaction(refundSignature, "confirmed");

  return { refundSignature };
}

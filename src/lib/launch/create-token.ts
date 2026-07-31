import {
  AuthorityType,
  MINT_SIZE,
  ACCOUNT_SIZE,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountInstruction,
  createInitializeAccount3Instruction,
  createInitializeMint2Instruction,
  createMintToInstruction,
  createSetAuthorityInstruction,
  createTransferInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import {
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  type Connection,
} from "@solana/web3.js";
import { TOKEN_DECIMALS } from "./constants";
import {
  computeAllocationAmounts,
  normalizeLaunchConfig,
  type LaunchConfig,
} from "./types";

export interface CreateTokenResult {
  transaction: Transaction;
  mintKeypair: Keypair;
  vestingAccountKeypair: Keypair;
  mint: string;
  creatorAta: string;
  vestingAccount: string;
  devAmount: number;
  publicAmount: number;
}

export async function buildCreateTokenTransaction(params: {
  connection: Connection;
  payer: PublicKey;
  config: LaunchConfig;
}): Promise<CreateTokenResult> {
  const { connection, payer, config: rawConfig } = params;
  const config = normalizeLaunchConfig(rawConfig);
  const mintKeypair = Keypair.generate();
  const vestingAccountKeypair = Keypair.generate();
  const mint = mintKeypair.publicKey;

  const { devAmount, publicAmount } = computeAllocationAmounts(config);
  const rawAmount = (amount: number) => BigInt(amount) * BigInt(10 ** TOKEN_DECIMALS);

  const creatorAta = getAssociatedTokenAddressSync(mint, payer, false, TOKEN_PROGRAM_ID);
  const mintLamports = await connection.getMinimumBalanceForRentExemption(MINT_SIZE);

  const vestingLamports = await connection.getMinimumBalanceForRentExemption(ACCOUNT_SIZE);

  const transaction = new Transaction();

  transaction.add(
    SystemProgram.createAccount({
      fromPubkey: payer,
      newAccountPubkey: mint,
      space: MINT_SIZE,
      lamports: mintLamports,
      programId: TOKEN_PROGRAM_ID,
    }),
    createInitializeMint2Instruction(
      mint,
      TOKEN_DECIMALS,
      payer,
      null,
      TOKEN_PROGRAM_ID,
    ),
    SystemProgram.createAccount({
      fromPubkey: payer,
      newAccountPubkey: vestingAccountKeypair.publicKey,
      space: ACCOUNT_SIZE,
      lamports: vestingLamports,
      programId: TOKEN_PROGRAM_ID,
    }),
    createInitializeAccount3Instruction(
      vestingAccountKeypair.publicKey,
      mint,
      vestingAccountKeypair.publicKey,
      TOKEN_PROGRAM_ID,
    ),
    createAssociatedTokenAccountInstruction(
      payer,
      creatorAta,
      payer,
      mint,
      TOKEN_PROGRAM_ID,
    ),
    createMintToInstruction(
      mint,
      creatorAta,
      payer,
      rawAmount(publicAmount),
      [],
      TOKEN_PROGRAM_ID,
    ),
    createMintToInstruction(
      mint,
      vestingAccountKeypair.publicKey,
      payer,
      rawAmount(devAmount),
      [],
      TOKEN_PROGRAM_ID,
    ),
    createSetAuthorityInstruction(
      mint,
      payer,
      AuthorityType.MintTokens,
      null,
      [],
      TOKEN_PROGRAM_ID,
    ),
  );

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;
  transaction.lastValidBlockHeight = lastValidBlockHeight;
  transaction.feePayer = payer;

  return {
    transaction,
    mintKeypair,
    vestingAccountKeypair,
    mint: mint.toBase58(),
    creatorAta: creatorAta.toBase58(),
    vestingAccount: vestingAccountKeypair.publicKey.toBase58(),
    devAmount,
    publicAmount,
  };
}

export async function buildClaimVestingTransaction(params: {
  connection: Connection;
  mint: PublicKey;
  owner: PublicKey;
  amount: number;
}): Promise<Transaction> {
  const { connection, mint, owner, amount } = params;
  const rawAmount = BigInt(amount) * BigInt(10 ** TOKEN_DECIMALS);

  const creatorAta = getAssociatedTokenAddressSync(mint, owner, false, TOKEN_PROGRAM_ID);
  const vestingAccounts = await connection.getTokenAccountsByOwner(owner, { mint });
  const vestingAccount = vestingAccounts.value.find(
    (entry) => entry.pubkey.toBase58() !== creatorAta.toBase58(),
  );

  if (!vestingAccount) {
    throw new Error("Vesting account not found for this token");
  }

  const transaction = new Transaction();
  transaction.add(
    createAssociatedTokenAccountInstruction(
      owner,
      creatorAta,
      owner,
      mint,
      TOKEN_PROGRAM_ID,
    ),
    createTransferInstruction(
      vestingAccount.pubkey,
      creatorAta,
      owner,
      rawAmount,
      [],
      TOKEN_PROGRAM_ID,
    ),
  );

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;
  transaction.lastValidBlockHeight = lastValidBlockHeight;
  transaction.feePayer = owner;

  return transaction;
}

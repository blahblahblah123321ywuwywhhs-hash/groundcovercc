import bs58 from "bs58";
import { Keypair, PublicKey } from "@solana/web3.js";

let cachedKeypair: Keypair | null | undefined;

export function isStackExchangeEscrowEnabled(): boolean {
  return Boolean(process.env.STACK_EXCHANGE_ESCROW_SECRET?.trim());
}

export function getStackExchangeEscrowKeypair(): Keypair | null {
  if (cachedKeypair !== undefined) return cachedKeypair;

  const raw = process.env.STACK_EXCHANGE_ESCROW_SECRET?.trim();
  if (!raw) {
    cachedKeypair = null;
    return null;
  }

  try {
    if (raw.startsWith("[")) {
      cachedKeypair = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(raw) as number[]));
    } else {
      cachedKeypair = Keypair.fromSecretKey(bs58.decode(raw));
    }
  } catch {
    cachedKeypair = null;
  }

  return cachedKeypair;
}

export function getStackExchangeEscrowAddress(): string | null {
  return getStackExchangeEscrowKeypair()?.publicKey.toBase58() ?? null;
}

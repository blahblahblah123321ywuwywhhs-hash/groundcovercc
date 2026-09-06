import "server-only";

import { Keypair, PublicKey } from "@solana/web3.js";
import bs58 from "bs58";

function parseTreasurySecret(raw: string): Keypair {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("Treasury wallet secret is empty.");
  }

  if (trimmed.startsWith("[")) {
    const bytes = JSON.parse(trimmed) as number[];
    return Keypair.fromSecretKey(Uint8Array.from(bytes));
  }

  return Keypair.fromSecretKey(bs58.decode(trimmed));
}

export function isTreasuryConfigured(): boolean {
  return Boolean(process.env.TREASURY_WALLET_SECRET?.trim());
}

export function getTreasuryKeypair(): Keypair {
  const secret = process.env.TREASURY_WALLET_SECRET?.trim();
  if (!secret) {
    throw new Error("TREASURY_WALLET_SECRET is not configured.");
  }
  return parseTreasurySecret(secret);
}

export function getTreasuryPublicKey(): PublicKey {
  return getTreasuryKeypair().publicKey;
}

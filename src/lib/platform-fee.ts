import { PublicKey } from "@solana/web3.js";
import { getAssociatedTokenAddressSync, TOKEN_PROGRAM_ID } from "@solana/spl-token";
import { SOL_MINT } from "@/lib/constants";

export function getPlatformFeeBps(): number {
  const raw = process.env.PLATFORM_FEE_BPS?.trim() ?? "30";
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.min(Math.round(parsed), 500);
}

export function getPlatformFeeWallet(): string | null {
  const wallet = process.env.PLATFORM_FEE_WALLET?.trim();
  if (!wallet) return null;
  try {
    new PublicKey(wallet);
    return wallet;
  } catch {
    return null;
  }
}

export function getPlatformFeeAccount(outputMint: string): string | null {
  const wallet = getPlatformFeeWallet();
  if (!wallet) return null;

  try {
    const mint = new PublicKey(outputMint);
    const owner = new PublicKey(wallet);
    return getAssociatedTokenAddressSync(mint, owner, false, TOKEN_PROGRAM_ID).toBase58();
  } catch {
    return null;
  }
}

export function estimatePlatformFeeLamports(amountLamports: string, feeBps: number): number {
  const amount = Number(amountLamports);
  if (!Number.isFinite(amount) || amount <= 0 || feeBps <= 0) return 0;
  return Math.floor((amount * feeBps) / 10_000);
}

export function formatPlatformFeeSol(lamports: number): string {
  return (lamports / 1e9).toFixed(6);
}

export function isPlatformFeeEnabled(): boolean {
  return getPlatformFeeBps() > 0 && Boolean(getPlatformFeeWallet());
}

export function getPlatformFeeLabel(): string {
  const bps = getPlatformFeeBps();
  return `${(bps / 100).toFixed(2)}%`;
}

/** Client-safe fee info exposed via API */
export function getPublicPlatformFeeInfo() {
  return {
    enabled: isPlatformFeeEnabled(),
    bps: getPlatformFeeBps(),
    label: getPlatformFeeLabel(),
    walletConfigured: Boolean(getPlatformFeeWallet()),
  };
}

export function getFeeMintForSide(side: "buy" | "sell", tokenMint: string): string {
  return side === "buy" ? tokenMint : SOL_MINT;
}

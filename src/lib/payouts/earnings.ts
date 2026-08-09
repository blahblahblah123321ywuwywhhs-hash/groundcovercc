import { LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import {
  getPlatformFeeBps,
  getPlatformFeeLabel,
  getPlatformFeeWallet,
  isPlatformFeeEnabled,
} from "@/lib/platform-fee";
import { getRpcConnection } from "@/lib/solana";

export interface PlatformEarnings {
  feeEnabled: boolean;
  feeBps: number;
  feeLabel: string;
  walletAddress: string | null;
  walletConfigured: boolean;
  solBalance: number | null;
  solBalanceLamports: number | null;
  solUsdPrice: number | null;
  estimatedUsd: number | null;
  solscanUrl: string | null;
}

async function fetchSolUsdPrice(): Promise<number | null> {
  try {
    const response = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd",
      { next: { revalidate: 60 } },
    );
    if (!response.ok) return null;
    const json = (await response.json()) as { solana?: { usd?: number } };
    const price = json.solana?.usd;
    return typeof price === "number" && Number.isFinite(price) ? price : null;
  } catch {
    return null;
  }
}

export async function getPlatformEarnings(): Promise<PlatformEarnings> {
  const walletAddress = getPlatformFeeWallet();
  const feeEnabled = isPlatformFeeEnabled();
  const feeBps = getPlatformFeeBps();
  const feeLabel = getPlatformFeeLabel();

  if (!walletAddress) {
    return {
      feeEnabled,
      feeBps,
      feeLabel,
      walletAddress: null,
      walletConfigured: false,
      solBalance: null,
      solBalanceLamports: null,
      solUsdPrice: null,
      estimatedUsd: null,
      solscanUrl: null,
    };
  }

  let solBalanceLamports: number | null = null;
  try {
    const connection = getRpcConnection();
    const lamports = await connection.getBalance(new PublicKey(walletAddress), "confirmed");
    solBalanceLamports = lamports;
  } catch {
    solBalanceLamports = null;
  }

  const solUsdPrice = await fetchSolUsdPrice();
  const solBalance =
    solBalanceLamports != null ? solBalanceLamports / LAMPORTS_PER_SOL : null;
  const estimatedUsd =
    solBalance != null && solUsdPrice != null ? solBalance * solUsdPrice : null;

  return {
    feeEnabled,
    feeBps,
    feeLabel,
    walletAddress,
    walletConfigured: true,
    solBalance,
    solBalanceLamports,
    solUsdPrice,
    estimatedUsd,
    solscanUrl: `https://solscan.io/account/${walletAddress}`,
  };
}

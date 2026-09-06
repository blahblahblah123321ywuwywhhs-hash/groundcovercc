import { LAMPORTS_PER_SOL, type Connection, type PublicKey } from "@solana/web3.js";

export async function fetchWalletBalanceLamports(
  publicKey: PublicKey,
  connection?: Connection,
): Promise<number | null> {
  const address = publicKey.toBase58();

  try {
    const response = await fetch(
      `/api/wallet/balance?address=${encodeURIComponent(address)}`,
      { cache: "no-store" },
    );
    if (response.ok) {
      const json = (await response.json()) as { lamports?: number };
      if (typeof json.lamports === "number") return json.lamports;
    }
  } catch {
    // Fall through to direct RPC.
  }

  if (!connection) return null;

  try {
    return await connection.getBalance(publicKey, "confirmed");
  } catch {
    return null;
  }
}

export function formatWalletSol(lamports: number): string {
  const sol = lamports / LAMPORTS_PER_SOL;
  if (sol === 0) return "0 SOL";
  if (sol >= 100) return `${sol.toFixed(2)} SOL`;
  if (sol >= 1) return `${sol.toFixed(3)} SOL`;
  return `${sol.toFixed(4)} SOL`;
}

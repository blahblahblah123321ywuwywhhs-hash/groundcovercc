import { clusterApiUrl, Connection } from "@solana/web3.js";

export function getRpcConnection(): Connection {
  const custom =
    process.env.NEXT_PUBLIC_RPC_URL?.trim() || process.env.RPC_URL?.trim();
  return new Connection(custom || clusterApiUrl("mainnet-beta"), "confirmed");
}

import { clusterApiUrl, Connection } from "@solana/web3.js";

export function getRpcConnection(): Connection {
  // RPC_URL is server-only (no NEXT_PUBLIC_ prefix). Undefined in browser bundles.
  const custom = process.env.RPC_URL?.trim();
  return new Connection(custom || clusterApiUrl("mainnet-beta"), "confirmed");
}

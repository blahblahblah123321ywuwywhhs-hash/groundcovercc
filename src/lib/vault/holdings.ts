"use client";

import { TOKEN_PROGRAM_ID } from "@solana/spl-token";
import type { Connection, PublicKey } from "@solana/web3.js";
import type { VaultEntry, WalletHolding } from "@/lib/vault/types";

export async function fetchWalletHoldings(
  connection: Connection,
  owner: PublicKey,
  entries: VaultEntry[],
): Promise<WalletHolding[]> {
  const response = await connection.getParsedTokenAccountsByOwner(owner, {
    programId: TOKEN_PROGRAM_ID,
  });

  const entryByMint = new Map(entries.map((entry) => [entry.mint, entry]));
  const holdings = new Map<string, WalletHolding>();

  for (const account of response.value) {
    const parsed = account.account.data.parsed.info;
    const mint = parsed.mint as string;
    const tokenAmount = parsed.tokenAmount;
    const balance = Number(tokenAmount.uiAmount ?? 0);

    if (balance <= 0) continue;

    const saved = entryByMint.get(mint);
    holdings.set(mint, {
      mint,
      symbol: saved?.symbol ?? shortenMint(mint),
      name: saved?.name ?? "Unknown token",
      poolAddress: saved?.poolAddress ?? mint,
      imageUrl: saved?.imageUrl,
      balance,
      rawBalance: tokenAmount.amount as string,
      decimals: tokenAmount.decimals as number,
      addedAt: saved?.addedAt ?? Date.now(),
      valueUsd: null,
    });
  }

  for (const entry of entries) {
    if (holdings.has(entry.mint)) continue;
    holdings.set(entry.mint, {
      mint: entry.mint,
      symbol: entry.symbol,
      name: entry.name,
      poolAddress: entry.poolAddress,
      imageUrl: entry.imageUrl,
      balance: 0,
      rawBalance: "0",
      decimals: 6,
      addedAt: entry.addedAt,
      valueUsd: null,
    });
  }

  return Array.from(holdings.values()).sort((a, b) => b.balance - a.balance);
}

function shortenMint(mint: string): string {
  return `${mint.slice(0, 4)}…`;
}

export const VAULT_REFRESH_EVENT = "groundcover:vault-refresh";

export function notifyVaultRefresh(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(VAULT_REFRESH_EVENT));
}

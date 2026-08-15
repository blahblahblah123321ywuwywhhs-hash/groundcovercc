import { PublicKey, type ParsedAccountData } from "@solana/web3.js";
import { getRpcConnection } from "@/lib/solana";
import type { HolderCategory } from "@/lib/demo/holders";

export interface LiveHolderBubble {
  /** Owner wallet (not token account). */
  address: string;
  label: string;
  percent: number;
  balance: number;
  category: HolderCategory;
  tokenAccounts: string[];
}

function categorizeHolder(index: number, percent: number): HolderCategory {
  if (index === 0 || percent >= 8) return "whale";
  if (index < 3 && percent >= 3) return "sniper";
  if (percent >= 2) return "bundler";
  if (index >= 8) return "fan";
  return "lp";
}

interface ParsedTokenAccount {
  tokenAccount: string;
  owner: string;
  balance: number;
}

function isSplTokenAccount(data: Buffer | ParsedAccountData): data is ParsedAccountData {
  return typeof data === "object" && "program" in data && data.program === "spl-token";
}

async function resolveTokenAccounts(
  tokenAccounts: PublicKey[],
): Promise<ParsedTokenAccount[]> {
  const connection = getRpcConnection();
  const infos = await connection.getMultipleParsedAccounts(tokenAccounts, {
    commitment: "confirmed",
  });
  const parsed: ParsedTokenAccount[] = [];

  for (let index = 0; index < tokenAccounts.length; index += 1) {
    const accountInfo = infos.value[index];
    const tokenAccount = tokenAccounts[index]?.toBase58();
    if (!tokenAccount || !accountInfo?.data || !isSplTokenAccount(accountInfo.data)) continue;

    const data = accountInfo.data as ParsedAccountData & {
      parsed: { info: { owner: string; tokenAmount: { uiAmount: number | null } } };
    };
    const balance = data.parsed.info.tokenAmount.uiAmount ?? 0;
    if (balance <= 0) continue;

    parsed.push({
      tokenAccount,
      owner: data.parsed.info.owner,
      balance,
    });
  }

  return parsed;
}

export async function fetchLiveHolderBubbles(mint: string): Promise<LiveHolderBubble[]> {
  try {
    const connection = getRpcConnection();
    const mintKey = new PublicKey(mint);
    const largest = await connection.getTokenLargestAccounts(mintKey, "confirmed");
    const tokenAccounts = largest.value
      .filter((account) => account.uiAmount && account.uiAmount > 0)
      .map((account) => account.address);

    if (tokenAccounts.length === 0) return [];

    const resolved = await resolveTokenAccounts(tokenAccounts);
    const total = resolved.reduce((sum, account) => sum + account.balance, 0);
    if (total <= 0) return [];

    const byOwner = new Map<string, { balance: number; tokenAccounts: string[] }>();
    for (const account of resolved) {
      const existing = byOwner.get(account.owner) ?? { balance: 0, tokenAccounts: [] };
      existing.balance += account.balance;
      existing.tokenAccounts.push(account.tokenAccount);
      byOwner.set(account.owner, existing);
    }

    return [...byOwner.entries()]
      .map(([owner, data]) => ({
        owner,
        balance: data.balance,
        tokenAccounts: data.tokenAccounts,
        percent: (data.balance / total) * 100,
      }))
      .sort((a, b) => b.balance - a.balance)
      .slice(0, 12)
      .map((entry, index) => ({
        address: entry.owner,
        label: `Holder ${index + 1}`,
        percent: entry.percent,
        balance: entry.balance,
        category: categorizeHolder(index, entry.percent),
        tokenAccounts: entry.tokenAccounts,
      }));
  } catch {
    return [];
  }
}

export function getBubblemapsEmbedUrl(mint: string): string {
  return `https://app.bubblemaps.io/map?chain=solana&address=${encodeURIComponent(mint)}&limit=80`;
}

export function getBubblemapsPartnerUrl(mint: string): string {
  return `https://iframe.bubblemaps.io/map?chain=solana&address=${encodeURIComponent(mint)}`;
}

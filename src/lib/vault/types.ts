export interface VaultEntry {
  mint: string;
  symbol: string;
  name: string;
  poolAddress: string;
  imageUrl?: string;
  addedAt: number;
}

export interface StackExchangeSummary {
  available: boolean;
  unlocked: boolean;
  daysUntilUnlock: number;
  tierLabel?: string;
}

export interface WalletHolding {
  mint: string;
  symbol: string;
  name: string;
  poolAddress: string;
  imageUrl?: string;
  balance: number;
  rawBalance: string;
  decimals: number;
  addedAt: number;
  valueUsd: number | null;
  priceUsd?: number | null;
  priceChange24h?: number | null;
  stackExchange?: StackExchangeSummary | null;
}

export const VAULT_STORAGE_KEY = "groundcover-vault";

export function loadVaultEntries(): VaultEntry[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as VaultEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveVaultEntries(entries: VaultEntry[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(entries));
}

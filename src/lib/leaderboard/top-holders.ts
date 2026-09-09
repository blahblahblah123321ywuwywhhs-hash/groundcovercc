import type { TopHolderEntry } from "@/lib/demo/types";
import { fetchTokenHolderBubbles } from "@/lib/leaderboard/token-holders";
import { getLeaderboardTokens } from "@/lib/leaderboard/tokens";
import { getAllUsers } from "@/lib/users/registry";
import type { TokenDetail } from "@/lib/types";

const BATCH_SIZE = 3;

function resolveHolderLabel(
  address: string,
  walletToUser: Map<string, { name: string | null; username: string | null }>,
): string {
  const user = walletToUser.get(address.toLowerCase());
  if (user?.name) return user.name;
  if (user?.username) return user.username;
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

async function holdersForToken(
  token: TokenDetail,
  walletToUser: Map<string, { name: string | null; username: string | null }>,
): Promise<TopHolderEntry[]> {
  const holders = await fetchTokenHolderBubbles(token.address);
  return holders.map((holder, index) => ({
    rank: index + 1,
    address: holder.address,
    displayName: holder.label.startsWith("Holder ")
      ? resolveHolderLabel(holder.address, walletToUser)
      : holder.label,
    symbol: token.symbol,
    tokenName: token.name,
    mint: token.address,
    poolAddress: token.poolAddress,
    balanceTokens: holder.balance,
    valueUsd: holder.balance * token.priceUsd,
    percentOfSupply: holder.percent,
  }));
}

export async function fetchTopHoldersLeaderboard(limit = 50): Promise<TopHolderEntry[]> {
  const [tokens, users] = await Promise.all([getLeaderboardTokens(), getAllUsers()]);
  const walletToUser = new Map(
    users
      .filter((user) => user.walletAddress)
      .map((user) => [
        user.walletAddress!.toLowerCase(),
        { name: user.name, username: user.username },
      ]),
  );

  const flat: TopHolderEntry[] = [];
  for (let index = 0; index < tokens.length; index += BATCH_SIZE) {
    const batch = tokens.slice(index, index + BATCH_SIZE);
    const groups = await Promise.all(
      batch.map((token) => holdersForToken(token, walletToUser)),
    );
    flat.push(...groups.flat());
  }

  return flat
    .sort((a, b) => b.valueUsd - a.valueUsd)
    .slice(0, limit)
    .map((entry, index) => ({
      ...entry,
      rank: index + 1,
    }));
}

export async function getTopHoldersForCoin(mint: string, limit = 20): Promise<TopHolderEntry[]> {
  const users = await getAllUsers();
  const walletToUser = new Map(
    users
      .filter((user) => user.walletAddress)
      .map((user) => [
        user.walletAddress!.toLowerCase(),
        { name: user.name, username: user.username },
      ]),
  );

  const tokens = await getLeaderboardTokens();
  const token = tokens.find((entry) => entry.address === mint);
  if (!token) {
    const holders = await fetchTokenHolderBubbles(mint);
    if (holders.length === 0) return [];
    return holders.slice(0, limit).map((holder, index) => ({
      rank: index + 1,
      address: holder.address,
      displayName: holder.label.startsWith("Holder ")
        ? resolveHolderLabel(holder.address, walletToUser)
        : holder.label,
      symbol: "—",
      tokenName: "Unknown",
      mint,
      poolAddress: mint,
      balanceTokens: holder.balance,
      valueUsd: 0,
      percentOfSupply: holder.percent,
    }));
  }

  const entries = await holdersForToken(token, walletToUser);
  return entries.slice(0, limit).map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));
}

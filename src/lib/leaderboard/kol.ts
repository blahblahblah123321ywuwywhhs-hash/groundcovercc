import type { KolLeaderboardEntry } from "@/lib/demo/types";
import { listAllFirstBuys } from "@/lib/launch/first-buy-store";
import {
  listFilledStackListings,
  type StackListing,
} from "@/lib/launch/stack-exchange-store";
import { RAP_SOL_PRICE_USD } from "@/lib/launch/rap";
import { getAllUsers } from "@/lib/users/registry";

interface MutableTrader {
  id: string;
  wallet: string;
  userId: string | null;
  wins: number;
  losses: number;
  volumeUsd: number;
  totalPnlUsd: number;
  bestTradeUsd: number;
  firstBuyCount: number;
  filledListings: StackListing[];
}

function traderKey(wallet: string): string {
  return wallet.toLowerCase();
}

function getOrCreateTrader(
  traders: Map<string, MutableTrader>,
  wallet: string,
): MutableTrader {
  const key = traderKey(wallet);
  const existing = traders.get(key);
  if (existing) return existing;

  const trader: MutableTrader = {
    id: key,
    wallet,
    userId: null,
    wins: 0,
    losses: 0,
    volumeUsd: 0,
    totalPnlUsd: 0,
    bestTradeUsd: 0,
    firstBuyCount: 0,
    filledListings: [],
  };
  traders.set(key, trader);
  return trader;
}

function processFilledListing(
  listing: StackListing,
  traders: Map<string, MutableTrader>,
): void {
  const trader = getOrCreateTrader(traders, listing.sellerWallet);
  trader.filledListings.push(listing);

  const amount = Number(listing.tokenAmount);
  if (!Number.isFinite(amount) || amount <= 0) return;

  const impliedSolPerToken = listing.askPriceSol / amount;
  const volumeUsd = listing.askPriceSol * RAP_SOL_PRICE_USD;
  const pnlUsd = (impliedSolPerToken - listing.rapSolPerToken) * amount * RAP_SOL_PRICE_USD;

  trader.volumeUsd += volumeUsd;
  trader.totalPnlUsd += pnlUsd;
  if (pnlUsd > trader.bestTradeUsd) trader.bestTradeUsd = pnlUsd;

  if (impliedSolPerToken >= listing.rapSolPerToken) {
    trader.wins += 1;
  } else {
    trader.losses += 1;
  }
}

function computeStreak(listings: StackListing[]): number {
  const sorted = [...listings].sort(
    (a, b) => (b.filledAt ?? b.createdAt) - (a.filledAt ?? a.createdAt),
  );

  let streak = 0;
  for (const listing of sorted) {
    const amount = Number(listing.tokenAmount);
    if (!Number.isFinite(amount) || amount <= 0) break;
    const impliedSolPerToken = listing.askPriceSol / amount;
    if (impliedSolPerToken >= listing.rapSolPerToken) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

function resolveProfile(
  trader: MutableTrader,
  byWallet: Map<string, { id: string; name: string | null; username: string | null }>,
  byId: Map<string, { name: string | null; username: string | null }>,
): { displayName: string; handle: string } {
  const user = trader.userId
    ? byId.get(trader.userId)
    : byWallet.get(traderKey(trader.wallet));

  const displayName =
    user?.name ??
    user?.username ??
    `${trader.wallet.slice(0, 4)}…${trader.wallet.slice(-4)}`;
  const handle =
    user?.username ??
    trader.wallet.slice(0, 8).toLowerCase();

  return { displayName, handle };
}

export async function fetchKolLeaderboard(limit = 100): Promise<KolLeaderboardEntry[]> {
  const [filledListings, firstBuys, users] = await Promise.all([
    listFilledStackListings(),
    listAllFirstBuys(),
    getAllUsers(),
  ]);

  const traders = new Map<string, MutableTrader>();

  for (const listing of filledListings) {
    processFilledListing(listing, traders);
  }

  for (const buy of firstBuys) {
    const trader = getOrCreateTrader(traders, buy.wallet);
    trader.userId = trader.userId ?? buy.userId;
    trader.firstBuyCount += 1;
  }

  const byWallet = new Map(
    users
      .filter((user) => user.walletAddress)
      .map((user) => [
        user.walletAddress!.toLowerCase(),
        { id: user.id, name: user.name, username: user.username },
      ]),
  );
  const byId = new Map(
    users.map((user) => [user.id, { name: user.name, username: user.username }]),
  );

  const entries = [...traders.values()]
    .map((trader) => {
      const profile = resolveProfile(trader, byWallet, byId);
      const winRate = trader.wins / Math.max(1, trader.wins + trader.losses);
      return {
        id: trader.userId ?? trader.id,
        handle: profile.handle,
        displayName: profile.displayName,
        wins: trader.wins,
        losses: trader.losses,
        winRate,
        totalPnlUsd: Math.round(trader.totalPnlUsd),
        volumeUsd: Math.round(trader.volumeUsd),
        bestTradeUsd: Math.round(trader.bestTradeUsd),
        streak: computeStreak(trader.filledListings),
        firstBuyCount: trader.firstBuyCount,
      };
    })
    .sort((a, b) => {
      if (b.totalPnlUsd !== a.totalPnlUsd) return b.totalPnlUsd - a.totalPnlUsd;
      if (b.wins !== a.wins) return b.wins - a.wins;
      if (b.firstBuyCount !== a.firstBuyCount) return b.firstBuyCount - a.firstBuyCount;
      return b.volumeUsd - a.volumeUsd;
    })
    .slice(0, limit)
    .map((entry, index) => ({
      rank: index + 1,
      id: entry.id,
      handle: entry.handle,
      displayName: entry.displayName,
      wins: entry.wins,
      losses: entry.losses,
      winRate: entry.winRate,
      totalPnlUsd: entry.totalPnlUsd,
      volumeUsd: entry.volumeUsd,
      bestTradeUsd: entry.bestTradeUsd,
      streak: entry.streak,
    }));

  return entries;
}

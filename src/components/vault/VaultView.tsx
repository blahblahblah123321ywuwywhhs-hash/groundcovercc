"use client";

import { Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { CloudSun, Layers, Loader2, ShoppingBag, Wallet } from "lucide-react";
import { AddFundsButton } from "@/components/wallet/AddFundsButton";
import { DepositStatusBanner } from "@/components/wallet/DepositStatusBanner";
import { VaultTokenCard } from "@/components/vault/VaultTokenCard";
import { useExperience } from "@/lib/experience/useExperience";
import { isCoolingOff } from "@/lib/experience/fan-copy";
import {
  fetchWalletHoldings,
  VAULT_REFRESH_EVENT,
} from "@/lib/vault/holdings";
import { useVault } from "@/lib/vault/context";
import type { WalletHolding } from "@/lib/vault/types";

async function enrichStackExchange(holding: WalletHolding): Promise<WalletHolding> {
  try {
    const response = await fetch(
      `/api/stack-exchange/listings?mint=${encodeURIComponent(holding.mint)}`,
    );
    if (!response.ok) {
      return { ...holding, stackExchange: null };
    }
    const json = (await response.json()) as {
      unlocked?: boolean;
      daysUntilUnlock?: number;
      tierLabel?: string;
    };
    return {
      ...holding,
      stackExchange: {
        available: true,
        unlocked: Boolean(json.unlocked),
        daysUntilUnlock: json.daysUntilUnlock ?? 0,
        tierLabel: json.tierLabel,
      },
    };
  } catch {
    return { ...holding, stackExchange: null };
  }
}

async function enrichHolding(holding: WalletHolding): Promise<WalletHolding> {
  try {
    const response = await fetch(`/api/token/${encodeURIComponent(holding.poolAddress)}`);
    if (!response.ok) return holding;
    const json = (await response.json()) as {
      token?: { priceUsd: number; priceChange24h: number };
    };
    const token = json.token;
    if (!token) return holding;

    return {
      ...holding,
      priceUsd: token.priceUsd,
      priceChange24h: token.priceChange24h,
      valueUsd: token.priceUsd * holding.balance,
    };
  } catch {
    return holding;
  }
}

export function VaultView() {
  const { connection } = useConnection();
  const { publicKey, connected } = useWallet();
  const { entries } = useVault();
  const { isFanSimple } = useExperience();
  const [holdings, setHoldings] = useState<WalletHolding[]>([]);
  const [solBalance, setSolBalance] = useState(0);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!connected || !publicKey) {
      setHoldings([]);
      setSolBalance(0);
      return;
    }

    setLoading(true);
    try {
      const [walletHoldings, lamports] = await Promise.all([
        fetchWalletHoldings(connection, publicKey, entries),
        connection.getBalance(publicKey),
      ]);
      const enriched = await Promise.all(
        walletHoldings.map(async (holding) => enrichStackExchange(await enrichHolding(holding))),
      );
      setHoldings(enriched);
      setSolBalance(lamports / LAMPORTS_PER_SOL);
    } finally {
      setLoading(false);
    }
  }, [connected, publicKey, connection, entries]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    window.addEventListener(VAULT_REFRESH_EVENT, refresh);
    return () => window.removeEventListener(VAULT_REFRESH_EVENT, refresh);
  }, [refresh]);

  const coolingCount = useMemo(
    () =>
      holdings.filter(
        (holding) =>
          holding.priceChange24h != null && isCoolingOff(holding.priceChange24h) && holding.balance > 0,
      ).length,
    [holdings],
  );

  if (!connected) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-zinc-100">
            {isFanSimple ? "My stack" : "My Vault"}
          </h1>
          <p className="text-sm text-zinc-500">Connect your wallet to see what you&apos;ve stacked.</p>
        </div>
        <div className="rounded-xl border border-zinc-800/40 bg-[#181818] p-8 text-center">
          <Wallet className="mx-auto mb-3 h-8 w-8 text-zinc-500" />
          <p className="text-sm text-zinc-500">
            Connect your wallet to stack artist coins and support rappers you follow.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Suspense fallback={null}>
        <DepositStatusBanner onComplete={refresh} />
      </Suspense>

      <div>
        <h1 className="text-xl font-semibold text-zinc-100">
          {isFanSimple ? "My stack" : "My Vault"}
        </h1>
        <p className="text-sm text-zinc-500">
          {isFanSimple
            ? "Stack market — your artist coins live here. Red days are normal, not a scam."
            : "Quick buy and sell on token pages. Stack coins here like your own chains."}
        </p>
      </div>

      {isFanSimple && coolingCount > 0 && (
        <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-4">
          <div className="flex items-start gap-3">
            <CloudSun className="mt-0.5 h-5 w-5 shrink-0 text-sky-300" />
            <div>
              <p className="text-sm font-medium text-sky-100">
                {coolingCount} coin{coolingCount === 1 ? "" : "s"} cooling off today
              </p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                That&apos;s a normal chill day — check{" "}
                <Link href="/announcements" className="text-zinc-300 hover:underline">
                  artist updates
                </Link>{" "}
                instead of staring at the chart.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-zinc-700/40 bg-zinc-800/40 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <ShoppingBag className="mt-0.5 h-5 w-5 shrink-0 text-zinc-300" />
            <div>
              <p className="text-sm font-medium text-zinc-100">Stack Exchange</p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                {isFanSimple
                  ? "Resell coins from your stack — tap List on Exchange on any coin below (opens after week 1 on that coin)."
                  : "List holdings for SOL on each coin’s page. Use the Stack Exchange button on a coin card below."}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="SOL balance" value={`${solBalance.toFixed(4)} SOL`}>
          <AddFundsButton className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-zinc-700/50 px-2.5 py-1 text-[11px] text-zinc-300 hover:border-zinc-600/50 hover:text-zinc-100" />
        </StatCard>
        <StatCard
          label={isFanSimple ? "Coins stacked" : "Tokens hoarded"}
          value={String(holdings.filter((h) => h.balance > 0).length)}
        />
        <StatCard label="Tracked coins" value={String(holdings.length)} />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-zinc-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          Loading your stack...
        </div>
      ) : holdings.length === 0 ? (
        <div className="rounded-xl border border-zinc-800/40 bg-[#181818] p-8 text-center">
          <Layers className="mx-auto mb-3 h-8 w-8 text-zinc-400" />
          <p className="text-sm text-zinc-400">Nothing in your stack yet.</p>
          <div className="mt-4 flex flex-col items-center gap-2 sm:flex-row sm:justify-center">
            <Link
              href="/market"
              className="inline-flex rounded-lg bg-zinc-200 px-4 py-2 text-sm font-semibold text-black hover:bg-zinc-300"
            >
              Discover rappers
            </Link>
            <Link href="/demo" className="text-sm text-sky-300 hover:underline">
              Try practice first
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {holdings.map((holding) => (
            <VaultTokenCard key={holding.mint} holding={holding} fanMode={isFanSimple} />
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  children,
}: {
  label: string;
  value: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-zinc-800/40 bg-[#181818] px-4 py-3">
      <p className="text-[10px] uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="mt-1 font-mono text-lg text-zinc-100">{value}</p>
      {children}
    </div>
  );
}

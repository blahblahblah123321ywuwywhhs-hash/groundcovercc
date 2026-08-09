"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { Layers, Loader2, Wallet } from "lucide-react";
import { VaultTokenCard } from "@/components/vault/VaultTokenCard";
import {
  fetchWalletHoldings,
  VAULT_REFRESH_EVENT,
} from "@/lib/vault/holdings";
import { useVault } from "@/lib/vault/context";
import type { WalletHolding } from "@/lib/vault/types";

export function VaultView() {
  const { connection } = useConnection();
  const { publicKey, connected } = useWallet();
  const { entries } = useVault();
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
      setHoldings(walletHoldings);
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

  if (!connected) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-zinc-100">My Vault</h1>
          <p className="text-sm text-zinc-500">Connect your wallet to view holdings.</p>
        </div>
        <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-8 text-center">
          <Wallet className="mx-auto mb-3 h-8 w-8 text-zinc-500" />
          <p className="text-sm text-zinc-500">
            Connect your wallet to hoard tokens and quick-trade from your stack.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-zinc-100">My Vault</h1>
        <p className="text-sm text-zinc-500">
          Quick buy and sell on token pages. Stack coins here like your own chains.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="SOL balance" value={`${solBalance.toFixed(4)} SOL`} />
        <StatCard label="Tokens hoarded" value={String(holdings.filter((h) => h.balance > 0).length)} />
        <StatCard label="Tracked coins" value={String(holdings.length)} />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-zinc-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          Loading your stack...
        </div>
      ) : holdings.length === 0 ? (
        <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-8 text-center">
          <Layers className="mx-auto mb-3 h-8 w-8 text-violet-400" />
          <p className="text-sm text-zinc-400">No tokens in your vault yet.</p>
          <Link
            href="/"
            className="mt-4 inline-flex rounded-lg bg-violet-500 px-4 py-2 text-sm font-semibold text-black hover:bg-violet-400"
          >
            Find a coin to hoard
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {holdings.map((holding) => (
            <VaultTokenCard key={holding.mint} holding={holding} />
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] px-4 py-3">
      <p className="text-[10px] uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="mt-1 font-mono text-lg text-zinc-100">{value}</p>
    </div>
  );
}

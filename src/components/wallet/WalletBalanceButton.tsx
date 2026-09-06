"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { fetchWalletBalanceLamports, formatWalletSol } from "@/lib/wallet/balance-client";
import { AddFundsButton } from "@/components/wallet/AddFundsButton";

const WalletMultiButton = dynamic(
  async () =>
    (await import("@solana/wallet-adapter-react-ui")).WalletMultiButton,
  { ssr: false },
);

export function WalletBalanceButton() {
  const { connection } = useConnection();
  const { publicKey, connected } = useWallet();
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const loadBalance = useCallback(async () => {
    if (!publicKey) {
      setBalance(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    const lamports = await fetchWalletBalanceLamports(publicKey, connection);
    setBalance(lamports);
    setLoading(false);
  }, [connection, publicKey]);

  useEffect(() => {
    void loadBalance();
    if (!publicKey) return;

    const subscriptionId = connection.onAccountChange(publicKey, (account) => {
      setBalance(account.lamports);
      setLoading(false);
    });
    const interval = setInterval(() => void loadBalance(), 30_000);

    return () => {
      connection.removeAccountChangeListener(subscriptionId);
      clearInterval(interval);
    };
  }, [connection, publicKey, loadBalance]);

  const label = !connected
    ? undefined
    : loading
      ? "…"
      : balance != null
        ? formatWalletSol(balance)
        : "—";

  return (
    <div className="flex items-center gap-2">
      {connected && <AddFundsButton className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-700/50 px-3 text-xs text-zinc-300 hover:border-zinc-600/50 hover:text-zinc-100" label="Add" />}
      <WalletMultiButton className="!h-9 !min-w-[6.5rem] !rounded-xl !bg-zinc-200 !px-4 !text-sm !font-normal !text-zinc-900 hover:!bg-white">
        {label}
      </WalletMultiButton>
    </div>
  );
}

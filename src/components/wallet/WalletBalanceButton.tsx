"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { fetchWalletBalanceLamports, formatWalletSol } from "@/lib/wallet/balance-client";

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
    <WalletMultiButton className="!h-9 !min-w-[6.5rem] !rounded-xl !bg-violet-500 !px-4 !text-sm !font-normal !text-black hover:!bg-violet-400">
      {label}
    </WalletMultiButton>
  );
}

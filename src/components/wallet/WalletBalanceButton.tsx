"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";

const WalletMultiButton = dynamic(
  async () =>
    (await import("@solana/wallet-adapter-react-ui")).WalletMultiButton,
  { ssr: false },
);

function formatWalletSol(lamports: number): string {
  const sol = lamports / LAMPORTS_PER_SOL;
  if (sol === 0) return "0 SOL";
  if (sol >= 100) return `${sol.toFixed(2)} SOL`;
  if (sol >= 1) return `${sol.toFixed(3)} SOL`;
  return `${sol.toFixed(4)} SOL`;
}

export function WalletBalanceButton() {
  const { connection } = useConnection();
  const { publicKey, connected } = useWallet();
  const [balance, setBalance] = useState<number | null>(null);

  const loadBalance = useCallback(async () => {
    if (!publicKey) {
      setBalance(null);
      return;
    }

    try {
      const lamports = await connection.getBalance(publicKey, "confirmed");
      setBalance(lamports);
    } catch {
      setBalance(null);
    }
  }, [connection, publicKey]);

  useEffect(() => {
    loadBalance();
    if (!publicKey) return;

    const subscriptionId = connection.onAccountChange(publicKey, (account) => {
      setBalance(account.lamports);
    });
    const interval = setInterval(loadBalance, 30_000);

    return () => {
      connection.removeAccountChangeListener(subscriptionId);
      clearInterval(interval);
    };
  }, [connection, publicKey, loadBalance]);

  const label =
    connected && balance != null
      ? formatWalletSol(balance)
      : connected
        ? "0 SOL"
        : undefined;

  return (
    <WalletMultiButton className="!h-9 !min-w-[6.5rem] !rounded-xl !bg-violet-500 !px-4 !text-sm !font-normal !text-black hover:!bg-violet-400">
      {label}
    </WalletMultiButton>
  );
}

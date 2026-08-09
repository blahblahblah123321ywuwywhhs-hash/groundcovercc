"use client";

import { useCallback, useEffect, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { Copy, Wallet } from "lucide-react";
import { shortenAddress } from "@/lib/format";

function formatSolBalance(lamports: number): string {
  const sol = lamports / LAMPORTS_PER_SOL;
  if (sol === 0) return "0 SOL";
  if (sol >= 100) return `${sol.toFixed(2)} SOL`;
  if (sol >= 1) return `${sol.toFixed(3)} SOL`;
  return `${sol.toFixed(4)} SOL`;
}

export function DepositPanel() {
  const { connection } = useConnection();
  const { publicKey, connected } = useWallet();
  const [balance, setBalance] = useState(0);
  const [copied, setCopied] = useState(false);

  const loadBalance = useCallback(async () => {
    if (!publicKey) {
      setBalance(0);
      return;
    }
    try {
      const lamports = await connection.getBalance(publicKey, "confirmed");
      setBalance(lamports);
    } catch {
      setBalance(0);
    }
  }, [connection, publicKey]);

  useEffect(() => {
    loadBalance();
    if (!publicKey) return;

    const subscriptionId = connection.onAccountChange(publicKey, (account) => {
      setBalance(account.lamports);
    });

    return () => {
      void connection.removeAccountChangeListener(subscriptionId);
    };
  }, [connection, publicKey, loadBalance]);

  const copyAddress = async () => {
    if (!publicKey) return;
    await navigator.clipboard.writeText(publicKey.toBase58());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-purple-900/25 bg-zinc-900/30 p-4">
        <div className="flex items-center gap-2 text-violet-300">
          <Wallet className="h-4 w-4" />
          <h4 className="text-sm font-semibold">Your balance</h4>
        </div>
        <p className="mt-2 font-mono text-2xl text-zinc-100">
          {connected ? formatSolBalance(balance) : "0 SOL"}
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          No extra apps — connect Phantom or Solflare, then fund this wallet.
        </p>
      </div>

      {!connected ? (
        <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-3 text-xs text-amber-100/90">
          Connect your wallet with the button in the header to deposit and trade.
        </div>
      ) : (
        <>
          <div>
            <p className="mb-2 text-xs uppercase tracking-wide text-zinc-500">Deposit address</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 break-all rounded-lg border border-purple-900/25 bg-zinc-900/60 px-3 py-2 text-xs text-zinc-300">
                {publicKey?.toBase58()}
              </code>
              <button
                type="button"
                onClick={copyAddress}
                className="inline-flex items-center gap-1 rounded-lg border border-purple-900/30 px-3 py-2 text-xs text-zinc-300 hover:border-violet-500/40"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>

          <ol className="space-y-2 text-xs leading-relaxed text-zinc-400">
            <li>1. Send SOL from an exchange or another wallet to this address.</li>
            <li>2. Balance updates here automatically — shows 0 until SOL arrives.</li>
            <li>3. Switch to Swap tab and buy tokens in-app. No Jupiter tab needed on web.</li>
          </ol>

          <p className="text-[11px] text-zinc-600">
            Short form: {shortenAddress(publicKey?.toBase58() ?? "", 6)}
          </p>
        </>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import { getAssociatedTokenAddress, getMint } from "@solana/spl-token";
import { SendConfirmDialog } from "@/components/send/SendConfirmDialog";
import { buildTokenTransferTransaction } from "@/lib/send/build-transfer";
import type { SendRecipient } from "@/lib/send/types";
import { parseNumber } from "@/lib/format";
import { recordSend } from "@/lib/trades/history";
import type { TokenDetail } from "@/lib/types";
import { notifyVaultRefresh } from "@/lib/vault/holdings";
import { cn } from "@/lib/utils";

const SEND_PERCENTAGES = [25, 50, 100] as const;

interface SendPanelProps {
  token: TokenDetail;
  embedded?: boolean;
}

function formatBalance(value: number, symbol: string): string {
  if (!Number.isFinite(value) || value === 0) return `0 ${symbol}`;
  if (value >= 1000) return `${value.toFixed(2)} ${symbol}`;
  if (value >= 1) return `${value.toFixed(4)} ${symbol}`;
  return `${value.toFixed(6)} ${symbol}`;
}

export function SendPanel({ token, embedded = false }: SendPanelProps) {
  const { publicKey, signTransaction, connected } = useWallet();
  const { connection } = useConnection();

  const [recipientInput, setRecipientInput] = useState("");
  const [amount, setAmount] = useState("");
  const [recipient, setRecipient] = useState<SendRecipient | null>(null);
  const [recipientLoading, setRecipientLoading] = useState(false);
  const [recipientError, setRecipientError] = useState<string | null>(null);
  const [tokenBalance, setTokenBalance] = useState(0);
  const [tokenDecimals, setTokenDecimals] = useState(6);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadBalance = useCallback(async () => {
    if (!publicKey) {
      setTokenBalance(0);
      return;
    }

    try {
      const mint = new PublicKey(token.address);
      const mintInfo = await getMint(connection, mint);
      setTokenDecimals(mintInfo.decimals);

      const ata = await getAssociatedTokenAddress(mint, publicKey);
      try {
        const account = await connection.getTokenAccountBalance(ata, "confirmed");
        setTokenBalance(Number(account.value.uiAmount ?? 0));
      } catch {
        setTokenBalance(0);
      }
    } catch {
      setTokenBalance(0);
    }
  }, [connection, publicKey, token.address]);

  useEffect(() => {
    loadBalance();
  }, [loadBalance]);

  useEffect(() => {
    const query = recipientInput.trim();
    if (!query) {
      setRecipient(null);
      setRecipientError(null);
      return;
    }

    const timer = setTimeout(async () => {
      setRecipientLoading(true);
      setRecipientError(null);
      try {
        const response = await fetch(
          `/api/users/recipient?q=${encodeURIComponent(query)}`,
        );
        const json = (await response.json()) as {
          recipient?: SendRecipient;
          error?: string;
        };
        if (!response.ok) {
          setRecipient(null);
          setRecipientError(json.error ?? "Could not find recipient.");
          return;
        }
        setRecipient(json.recipient ?? null);
      } catch {
        setRecipient(null);
        setRecipientError("Could not look up recipient.");
      } finally {
        setRecipientLoading(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [recipientInput]);

  const parsedAmount = useMemo(() => parseNumber(amount), [amount]);
  const amountValid = parsedAmount > 0 && parsedAmount <= tokenBalance;

  const setSendPercent = (percent: number) => {
    const value = (tokenBalance * percent) / 100;
    setAmount(value === 0 ? "0" : value.toFixed(Math.min(tokenDecimals, 6)));
  };

  const resetConfirm = useCallback(() => {
    setConfirmOpen(false);
    setExecuting(false);
    setStatus(null);
  }, []);

  const executeSend = useCallback(async () => {
    if (!connected || !publicKey || !signTransaction || !recipient) {
      setError("Connect your wallet to send tokens.");
      resetConfirm();
      return;
    }

    if (recipient.walletAddress === publicKey.toBase58()) {
      setError("You cannot send tokens to yourself.");
      resetConfirm();
      return;
    }

    if (!amountValid) {
      setError("Enter a valid amount within your balance.");
      resetConfirm();
      return;
    }

    setExecuting(true);
    setError(null);
    setStatus("Building transfer...");

    try {
      const mint = new PublicKey(token.address);
      const rawAmount = BigInt(Math.floor(parsedAmount * 10 ** tokenDecimals));
      const transaction = await buildTokenTransferTransaction({
        connection,
        mint,
        sender: publicKey,
        recipient: new PublicKey(recipient.walletAddress),
        amount: rawAmount,
      });

      setStatus("Sign in wallet...");
      const signed = await signTransaction(transaction);

      setStatus("Sending transfer...");
      const signature = await connection.sendRawTransaction(signed.serialize(), {
        skipPreflight: false,
        maxRetries: 2,
      });
      await connection.confirmTransaction(signature, "confirmed");

      recordSend({
        mint: token.address,
        symbol: token.symbol,
        name: token.name,
        poolAddress: token.poolAddress,
        amount: parsedAmount,
        recipient: recipient.displayLabel,
        priceUsd: token.priceUsd,
      });

      notifyVaultRefresh();
      await loadBalance();

      setAmount("");
      setRecipientInput("");
      setRecipient(null);
      setStatus(`Sent ${parsedAmount} ${token.symbol} to ${recipient.displayLabel}`);
      resetConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Send failed.");
      resetConfirm();
    }
  }, [
    amountValid,
    connected,
    connection,
    loadBalance,
    parsedAmount,
    publicKey,
    recipient,
    resetConfirm,
    signTransaction,
    token.address,
    token.name,
    token.poolAddress,
    token.priceUsd,
    token.symbol,
    tokenDecimals,
  ]);

  const startSend = () => {
    setError(null);
    setStatus(null);

    if (!connected) {
      setError("Connect your wallet to send tokens.");
      return;
    }
    if (!recipient) {
      setError(recipientError ?? "Enter a valid recipient.");
      return;
    }
    if (!amountValid) {
      setError("Enter an amount within your balance.");
      return;
    }

    setConfirmOpen(true);
  };

  return (
    <div className={cn(!embedded && "rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4")}>
      <div className="mb-4">
        <p className="text-xs text-zinc-500">
          Balance: {formatBalance(tokenBalance, token.symbol)}
        </p>
      </div>

      <div className="space-y-3">
        <Field label="Send to">
          <input
            value={recipientInput}
            onChange={(event) => setRecipientInput(event.target.value)}
            placeholder="@username or wallet address"
            className="w-full rounded-xl border border-purple-900/30 bg-zinc-900/60 px-3 py-3 text-sm text-zinc-100 outline-none focus:border-violet-500/40"
          />
          {recipientLoading && (
            <p className="mt-1 text-xs text-zinc-500">Looking up recipient…</p>
          )}
          {recipient && !recipientLoading && (
            <p className="mt-1 text-xs text-emerald-400">
              Ready to send to {recipient.displayLabel}
            </p>
          )}
          {recipientError && !recipientLoading && (
            <p className="mt-1 text-xs text-rose-400">{recipientError}</p>
          )}
        </Field>

        <Field label="Amount">
          <div className="flex gap-2">
            <input
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              inputMode="decimal"
              placeholder="0"
              className="w-full rounded-xl border border-purple-900/30 bg-zinc-900/60 px-3 py-3 text-sm text-zinc-100 outline-none focus:border-violet-500/40"
            />
            <button
              type="button"
              onClick={() => setSendPercent(100)}
              className="shrink-0 rounded-xl border border-purple-900/30 px-3 text-xs text-zinc-400 hover:text-zinc-200"
            >
              Max
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {SEND_PERCENTAGES.map((percent) => (
              <button
                key={percent}
                type="button"
                onClick={() => setSendPercent(percent)}
                className="rounded-lg border border-purple-900/30 px-2.5 py-1 text-xs text-zinc-400 hover:border-violet-500/30 hover:text-violet-200"
              >
                {percent}%
              </button>
            ))}
          </div>
        </Field>
      </div>

      {error && (
        <p className="mt-3 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {error}
        </p>
      )}
      {status && (
        <p className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
          {status}
        </p>
      )}

      <button
        type="button"
        onClick={startSend}
        disabled={!connected || !recipient || !amountValid || recipientLoading}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-500 py-3 text-sm font-semibold text-black transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Send {token.symbol}
      </button>

      <p className="mt-3 text-[11px] leading-relaxed text-zinc-500">
        Transfers start after a 10-second countdown. Cancel anytime before it finishes.
      </p>

      <SendConfirmDialog
        open={confirmOpen}
        amountLabel={amount || "0"}
        tokenSymbol={token.symbol}
        recipientLabel={recipient?.displayLabel ?? recipientInput}
        executing={executing}
        onCancel={resetConfirm}
        onComplete={executeSend}
      />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-zinc-400">{label}</span>
      {children}
    </label>
  );
}

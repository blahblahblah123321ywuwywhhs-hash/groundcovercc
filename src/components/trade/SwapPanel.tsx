"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { VersionedTransaction } from "@solana/web3.js";
import { ArrowDownUp, Loader2 } from "lucide-react";
import { SOL_MINT } from "@/lib/constants";
import { formatUsd, parseNumber } from "@/lib/format";
import { fromRawAmount, toLamports } from "@/lib/jupiter";
import type { SwapQuote, TokenDetail } from "@/lib/types";
import type { TrustReport } from "@/lib/launch/trust";
import { notifyVaultRefresh } from "@/lib/vault/holdings";
import { useVault } from "@/lib/vault/context";
import { cn } from "@/lib/utils";

const QUICK_BUY_AMOUNTS = ["0.1", "0.25", "0.5", "1"] as const;

interface SwapPanelProps {
  token: TokenDetail;
  trust?: TrustReport;
  initialSide?: Side;
}

type Side = "buy" | "sell";

export function SwapPanel({ token, trust, initialSide = "buy" }: SwapPanelProps) {
  const { publicKey, signTransaction, connected } = useWallet();
  const { connection } = useConnection();
  const { addEntry } = useVault();
  const [side, setSide] = useState<Side>(initialSide);
  const [amount, setAmount] = useState("0.1");
  const [slippage, setSlippage] = useState("1");
  const [quote, setQuote] = useState<SwapQuote | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);
  const [swapping, setSwapping] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [platformFeeLabel, setPlatformFeeLabel] = useState<string | null>(null);

  const inputMint = side === "buy" ? SOL_MINT : token.address;
  const outputMint = side === "buy" ? token.address : SOL_MINT;

  const rawAmount = useMemo(() => {
    if (side === "buy") return toLamports(amount);
    const decimals = 6;
    const parsed = parseNumber(amount);
    return String(Math.floor(parsed * 10 ** decimals));
  }, [amount, side]);

  const fetchQuote = useCallback(async () => {
    if (!amount || parseNumber(amount) <= 0) {
      setQuote(null);
      return;
    }

    setLoadingQuote(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        inputMint,
        outputMint,
        amount: rawAmount,
        slippageBps: String(Math.round(parseNumber(slippage) * 100)),
      });

      const res = await fetch(`/api/quote?${params.toString()}`);
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error ?? "Failed to fetch quote");
      }

      setQuote(json.quote);
    } catch (err) {
      setQuote(null);
      setError(err instanceof Error ? err.message : "Quote failed");
    } finally {
      setLoadingQuote(false);
    }
  }, [amount, inputMint, outputMint, rawAmount, slippage]);

  useEffect(() => {
    setSide(initialSide);
  }, [initialSide]);

  useEffect(() => {
    fetch("/api/platform-fee")
      .then(async (response) => {
        const json = (await response.json()) as { enabled?: boolean; label?: string };
        if (json.enabled && json.label) {
          setPlatformFeeLabel(json.label);
        }
      })
      .catch(() => {
        // Fee display is optional.
      });
  }, []);

  useEffect(() => {
    const timer = setTimeout(fetchQuote, 400);
    return () => clearTimeout(timer);
  }, [fetchQuote]);

  const estimatedOutput = useMemo(() => {
    if (!quote) return null;
    if (side === "buy") {
      return fromRawAmount(quote.outAmount, 6);
    }
    return fromRawAmount(quote.outAmount, 9);
  }, [quote, side]);

  const executeSwap = async () => {
    if (!connected || !publicKey || !signTransaction || !quote) {
      setError("Connect your wallet to trade");
      return;
    }

    setSwapping(true);
    setError(null);
    setStatus("Building transaction...");

    try {
      const res = await fetch("/api/swap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quoteResponse: quote,
          userPublicKey: publicKey.toBase58(),
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error ?? "Swap build failed");
      }

      setStatus("Sign in wallet...");
      const txBuffer = Uint8Array.from(atob(json.swapTransaction), (char) =>
        char.charCodeAt(0),
      );
      const transaction = VersionedTransaction.deserialize(txBuffer);
      const signed = await signTransaction(transaction);

      setStatus("Sending transaction...");
      const signature = await connection.sendRawTransaction(signed.serialize(), {
        skipPreflight: true,
        maxRetries: 2,
      });

      await connection.confirmTransaction(signature, "confirmed");

      if (side === "buy") {
        addEntry({
          mint: token.address,
          symbol: token.symbol,
          name: token.name,
          poolAddress: token.poolAddress,
          imageUrl: token.imageUrl,
        });
      }

      notifyVaultRefresh();
      setStatus(
        side === "buy"
          ? `Bought ${token.symbol} — stacked in your vault`
          : `Sold ${token.symbol}: ${signature.slice(0, 8)}...`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Swap failed");
      setStatus(null);
    } finally {
      setSwapping(false);
    }
  };

  return (
    <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-zinc-100">Quick Swap</h3>
        <ArrowDownUp className="h-4 w-4 text-zinc-500" />
      </div>

      {trust && trust.level !== "verified" && (
        <div className="mb-4 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2.5 text-xs leading-relaxed text-amber-100/90">
          {trust.level === "unverified"
            ? "This token is not fully verified. High rug-pull risk — avoid large buys."
            : "Safeguards are still being finalized. Double-check the safety checklist above before buying."}
        </div>
      )}

      <div className="mb-4 grid grid-cols-2 gap-2 rounded-lg border border-purple-900/30 p-1">
        {(["buy", "sell"] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setSide(value)}
            className={cn(
              "rounded-md py-2 text-sm font-medium capitalize transition",
              side === value
                ? value === "buy"
                  ? "bg-violet-500/15 text-violet-300"
                  : "bg-rose-500/15 text-rose-300"
                : "text-zinc-500 hover:text-zinc-300",
            )}
          >
            {value}
          </button>
        ))}
      </div>

      <label className="mb-2 block text-xs uppercase tracking-wide text-zinc-500">
        {side === "buy" ? "Pay (SOL)" : `Sell (${token.symbol})`}
      </label>

      {side === "buy" && (
        <div className="mb-3 flex flex-wrap gap-2">
          {QUICK_BUY_AMOUNTS.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setAmount(value)}
              className={cn(
                "rounded-md border px-2.5 py-1 text-xs font-medium transition",
                amount === value
                  ? "border-violet-500/40 bg-violet-500/15 text-violet-200"
                  : "border-purple-900/30 text-zinc-500 hover:text-zinc-300",
              )}
            >
              {value} SOL
            </button>
          ))}
        </div>
      )}

      <input
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
        inputMode="decimal"
        className="mb-4 w-full rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2.5 font-mono text-sm text-zinc-100 outline-none focus:border-violet-500/50"
      />

      <div className="mb-4 flex items-center justify-between text-xs text-zinc-500">
        <span>Slippage</span>
        <div className="flex gap-1">
          {["0.5", "1", "2"].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setSlippage(value)}
              className={cn(
                "rounded-md px-2 py-1",
                slippage === value
                  ? "bg-zinc-800 text-zinc-200"
                  : "text-zinc-500 hover:text-zinc-300",
              )}
            >
              {value}%
            </button>
          ))}
        </div>
      </div>

      <div className="mb-4 space-y-2 rounded-lg border border-purple-900/25 bg-zinc-900/30 p-3 text-xs">
        <div className="flex justify-between text-zinc-400">
          <span>You receive</span>
          <span className="font-mono text-zinc-200">
            {loadingQuote ? "..." : estimatedOutput?.toFixed(6) ?? "—"}{" "}
            {side === "buy" ? token.symbol : "SOL"}
          </span>
        </div>
        <div className="flex justify-between text-zinc-400">
          <span>Price impact</span>
          <span className="font-mono text-zinc-200">
            {quote ? `${quote.priceImpactPct.toFixed(2)}%` : "—"}
          </span>
        </div>
        <div className="flex justify-between text-zinc-400">
          <span>Token price</span>
          <span className="font-mono text-zinc-200">{formatUsd(token.priceUsd)}</span>
        </div>
        {platformFeeLabel && (
          <div className="flex justify-between text-zinc-400">
            <span>Platform fee</span>
            <span className="font-mono text-zinc-200">{platformFeeLabel}</span>
          </div>
        )}
      </div>

      {error && (
        <p className="mb-3 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {error}
        </p>
      )}

      {status && (
        <p className="mb-3 rounded-lg border border-violet-500/20 bg-violet-500/10 px-3 py-2 text-xs text-violet-300">
          {status}
        </p>
      )}

      <button
        type="button"
        onClick={executeSwap}
        disabled={!quote || swapping || loadingQuote}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-violet-500 py-3 text-sm font-semibold text-black transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {(swapping || loadingQuote) && <Loader2 className="h-4 w-4 animate-spin" />}
        {!connected ? "Connect Wallet to Trade" : side === "buy" ? `Buy ${token.symbol}` : `Sell ${token.symbol}`}
      </button>
    </div>
  );
}

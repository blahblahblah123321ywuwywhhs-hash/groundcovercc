"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL, PublicKey, VersionedTransaction } from "@solana/web3.js";
import { getAssociatedTokenAddress, getMint } from "@solana/spl-token";
import { Loader2 } from "lucide-react";
import { formatRpcError } from "@/lib/wallet/rpc-errors";
import { fetchWalletBalanceLamports } from "@/lib/wallet/balance-client";
import { SOL_MINT } from "@/lib/constants";
import { formatUsd, parseNumber } from "@/lib/format";
import { fromRawAmount, toLamports } from "@/lib/jupiter";
import type { SwapQuote, TokenDetail } from "@/lib/types";
import { evaluateInsiderTradeGuardrails } from "@/lib/launch/fan-guardrails";
import type { TrustReport } from "@/lib/launch/trust";
import type { RegisteredLaunch } from "@/lib/launch/types";
import { notifyVaultRefresh } from "@/lib/vault/holdings";
import { recordTrade } from "@/lib/trades/history";
import { useVault } from "@/lib/vault/context";
import { useExperience } from "@/lib/experience/useExperience";
import { useSettings } from "@/lib/settings/context";
import {
  estimatePlatformFeeLamports,
  getPlatformFeeBps,
} from "@/lib/platform-fee";
import {
  fanBuyButtonLabel,
  fanSellButtonLabel,
  fanSideLabel,
  FAN_STARTER_SOL_AMOUNTS,
  hasCompletedRealBuy,
  markRealBuyCompleted,
} from "@/lib/experience/fan-copy";
import {
  evaluateFanSwapGuardrails,
  fanSlippageBps,
  recordFanBuySpend,
} from "@/lib/experience/fan-safety";
import {
  FAN_SAFE_HEADER,
  FAN_SLIPPAGE_HEADER,
  MARKET_MODE_HEADER,
} from "@/lib/experience/fan-guardrail-headers";
import type { MarketMode } from "@/lib/experience/market-modes";
import { FanSellConfirmDialog } from "@/components/trade/FanSellConfirmDialog";
import { FanStackExitHint } from "@/components/experience/FanStackExitHint";
import { cn } from "@/lib/utils";

const PRO_SELL_PERCENTAGES = [25, 50, 100] as const;

interface SwapPanelProps {
  token: TokenDetail;
  launch?: RegisteredLaunch | null;
  trust?: TrustReport;
  initialSide?: Side;
  embedded?: boolean;
  swapDisabled?: boolean;
  buyDisabled?: boolean;
  disabledMessage?: string;
  marketMode?: MarketMode;
}

type Side = "buy" | "sell";

function formatBalance(value: number, symbol: string): string {
  if (!Number.isFinite(value) || value === 0) return `0 ${symbol}`;
  if (value >= 1000) return `${value.toFixed(2)} ${symbol}`;
  if (value >= 1) return `${value.toFixed(4)} ${symbol}`;
  return `${value.toFixed(6)} ${symbol}`;
}

export function SwapPanel({
  token,
  launch,
  trust,
  initialSide = "buy",
  embedded = false,
  swapDisabled = false,
  buyDisabled = false,
  disabledMessage,
  marketMode = "hoard",
}: SwapPanelProps) {
  const { publicKey, signTransaction, connected } = useWallet();
  const { connection } = useConnection();
  const { addEntry } = useVault();
  const { isFanSimple } = useExperience();
  const { settings } = useSettings();
  const [side, setSide] = useState<Side>(initialSide);
  const [amount, setAmount] = useState("0.1");
  const [firstBuyDone, setFirstBuyDone] = useState(() =>
    typeof window !== "undefined" ? hasCompletedRealBuy() : false,
  );
  const [slippage, setSlippage] = useState("1");
  const [quote, setQuote] = useState<SwapQuote | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);
  const [swapping, setSwapping] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [platformFeeLabel, setPlatformFeeLabel] = useState<string | null>(null);
  const [solBalance, setSolBalance] = useState(0);
  const [tokenBalance, setTokenBalance] = useState(0);
  const [tokenDecimals, setTokenDecimals] = useState(6);
  const [sellConfirmOpen, setSellConfirmOpen] = useState(false);

  const inputMint = side === "buy" ? SOL_MINT : token.address;
  const outputMint = side === "buy" ? token.address : SOL_MINT;
  const quickBuyAmounts = isFanSimple
    ? [...FAN_STARTER_SOL_AMOUNTS]
    : settings.buyOrderPresets;
  const showFirstBuyHint = isFanSimple && side === "buy" && !firstBuyDone;
  const fanSlippagePct = (fanSlippageBps(marketMode) / 100).toFixed(1);

  const rawAmount = useMemo(() => {
    if (side === "buy") return toLamports(amount);
    const parsed = parseNumber(amount);
    return String(Math.floor(parsed * 10 ** tokenDecimals));
  }, [amount, side, tokenDecimals]);

  const loadBalances = useCallback(async () => {
    if (!publicKey) {
      setSolBalance(0);
      setTokenBalance(0);
      return;
    }

    try {
      const lamports = await fetchWalletBalanceLamports(publicKey, connection);
      setSolBalance(lamports != null ? lamports / LAMPORTS_PER_SOL : 0);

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
      setSolBalance(0);
      setTokenBalance(0);
    }
  }, [connection, publicKey, token.address]);

  const fetchQuote = useCallback(async () => {
    if (!amount || parseNumber(amount) <= 0) {
      setQuote(null);
      return;
    }

    setLoadingQuote(true);
    setError(null);

    try {
      const slippageBps = isFanSimple
        ? fanSlippageBps(marketMode)
        : Math.round(parseNumber(slippage) * 100);

      const params = new URLSearchParams({
        inputMint,
        outputMint,
        amount: rawAmount,
        slippageBps: String(slippageBps),
      });

      const res = await fetch(`/api/quote?${params.toString()}`, {
        headers: isFanSimple
          ? {
              [FAN_SAFE_HEADER]: "1",
              [MARKET_MODE_HEADER]: marketMode,
            }
          : undefined,
      });
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error ?? "Failed to fetch quote");
      }

      setQuote(json.quote);
    } catch (err) {
      setQuote(null);
      const message = err instanceof Error ? err.message : "Quote failed";
      setError(
        message.includes("fetch failed") || message.includes("Failed to fetch")
          ? "Swap quote service unavailable. Try again in a moment."
          : message,
      );
    } finally {
      setLoadingQuote(false);
    }
  }, [amount, inputMint, outputMint, rawAmount, slippage, isFanSimple, marketMode]);

  useEffect(() => {
    setSide(initialSide);
  }, [initialSide]);

  useEffect(() => {
    loadBalances();
  }, [loadBalances]);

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
    if (isFanSimple) {
      setSlippage(fanSlippagePct);
    }
  }, [isFanSimple, fanSlippagePct, marketMode]);

  useEffect(() => {
    const timer = setTimeout(fetchQuote, 400);
    return () => clearTimeout(timer);
  }, [fetchQuote]);

  const estimatedOutput = useMemo(() => {
    if (!quote) return null;
    if (side === "buy") {
      return fromRawAmount(quote.outAmount, tokenDecimals);
    }
    return fromRawAmount(quote.outAmount, 9);
  }, [quote, side, tokenDecimals]);

  const setMaxAmount = () => {
    if (side === "buy") {
      const reserve = 0.01;
      const max = Math.max(solBalance - reserve, 0);
      setAmount(max === 0 ? "0" : max.toFixed(4));
      return;
    }
    setAmount(tokenBalance === 0 ? "0" : tokenBalance.toString());
  };

  const setSellPercent = (percent: number) => {
    const value = (tokenBalance * percent) / 100;
    setAmount(value === 0 ? "0" : value.toFixed(Math.min(tokenDecimals, 6)));
  };

  const amountNum = parseNumber(amount);
  const sellPercentOfBalance =
    side === "sell" && tokenBalance > 0 ? (amountNum / tokenBalance) * 100 : 0;

  const insiderGuardrails =
    launch && publicKey
      ? evaluateInsiderTradeGuardrails({
          launch,
          wallet: publicKey.toBase58(),
          side,
        })
      : null;

  const fanGuardrails = isFanSimple
    ? evaluateFanSwapGuardrails({
        side,
        amountSol: side === "buy" ? amountNum : 0,
        sellPercentOfBalance,
        priceImpactPct: quote?.priceImpactPct ?? null,
        liquidityUsd: token.liquidityUsd,
        trustLevel: trust?.level,
        priceChange24h: token.priceChange24h,
        marketMode,
        isFirstBuy: side === "buy" && !firstBuyDone,
      })
    : null;

  const runSwap = async () => {
    if (!connected || !publicKey || !signTransaction || !quote) {
      setError("Connect your wallet to trade");
      return;
    }

    setSwapping(true);
    setError(null);
    setStatus("Building transaction...");

    try {
      const slippageBps = isFanSimple
        ? fanSlippageBps(marketMode)
        : Math.round(parseNumber(slippage) * 100);

      const res = await fetch("/api/swap", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(isFanSimple
            ? {
                [FAN_SAFE_HEADER]: "1",
                [MARKET_MODE_HEADER]: marketMode,
                [FAN_SLIPPAGE_HEADER]: String(slippageBps),
              }
            : {}),
        },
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

      const amountInNum = parseNumber(amount);
      const outNum = estimatedOutput ?? 0;

      recordTrade({
        mint: token.address,
        symbol: token.symbol,
        name: token.name,
        poolAddress: token.poolAddress,
        side,
        amountIn: amountInNum,
        amountOut: outNum,
        unitIn: side === "buy" ? "SOL" : token.symbol,
        unitOut: side === "buy" ? token.symbol : "SOL",
        priceUsd: token.priceUsd,
      });

      if (side === "buy") {
        addEntry({
          mint: token.address,
          symbol: token.symbol,
          name: token.name,
          poolAddress: token.poolAddress,
          imageUrl: token.imageUrl,
        });
        markRealBuyCompleted();
        setFirstBuyDone(true);
        if (isFanSimple) {
          recordFanBuySpend(amountInNum);
        }
      }

      notifyVaultRefresh();
      await loadBalances();

      const swapAmountForFee = side === "buy" ? quote?.outAmount : quote?.inAmount;
      const feeAmount =
        quote?.platformFee?.amount ??
        (swapAmountForFee
          ? String(estimatePlatformFeeLamports(swapAmountForFee, getPlatformFeeBps()))
          : undefined);

      if (side === "buy" && publicKey) {
        fetch("/api/trades/first-buy", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mint: token.address,
            wallet: publicKey.toBase58(),
            signature,
            symbol: token.symbol,
            side: "buy",
          }),
        }).catch(() => {
          // Badge + serial tracking is best-effort after a confirmed swap.
        });
      }

      if (feeAmount) {
        fetch("/api/trades/graduation-fee", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mint: token.address,
            side,
            signature,
            feeAmount,
          }),
        }).catch(() => {
          // Graduation fee accrual is best-effort after a confirmed swap.
        });
      }

      setStatus(
        side === "buy"
          ? isFanSimple
            ? `Stacked ${token.symbol} — check My stack anytime`
            : `Bought ${token.symbol} — stacked in your vault`
          : isFanSimple
            ? `Cashed out ${token.symbol}`
            : `Sold ${token.symbol}: ${signature.slice(0, 8)}...`,
      );
    } catch (err) {
      setError(formatRpcError(err));
      setStatus(null);
    } finally {
      setSwapping(false);
      setSellConfirmOpen(false);
    }
  };

  const executeSwap = () => {
    if (insiderGuardrails && !insiderGuardrails.canProceed) {
      setError(insiderGuardrails.blockedReason);
      return;
    }
    if (fanGuardrails && !fanGuardrails.canProceed) {
      setError(fanGuardrails.blockedReason);
      return;
    }
    if (fanGuardrails?.needsSellConfirm && side === "sell") {
      setSellConfirmOpen(true);
      return;
    }
    void runSwap();
  };

  useEffect(() => {
    if (buyDisabled && side === "buy") setSide("sell");
  }, [buyDisabled, side]);

  const sellPercentages = isFanSimple
    ? marketMode === "chart"
      ? ([25, 50, 100] as const)
      : ([25, 50] as const)
    : PRO_SELL_PERCENTAGES;

  const content = (
    <>
      {(swapDisabled || disabledMessage) && (
        <div className="mb-4 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2.5 text-xs text-amber-100/90">
          {disabledMessage ?? "Live Jupiter market is closed for this coin."}
        </div>
      )}

      {insiderGuardrails?.blockedReason && (
        <div className="mb-4 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2.5 text-xs leading-relaxed text-rose-200">
          {insiderGuardrails.blockedReason}
        </div>
      )}

      {isFanSimple && fanGuardrails && (
        <>
          {fanGuardrails.blockedReason && (
            <div className="mb-4 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2.5 text-xs leading-relaxed text-rose-200">
              {fanGuardrails.blockedReason}
            </div>
          )}
          {fanGuardrails.warnings.map((warning) => (
            <div
              key={warning}
              className="mb-4 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2.5 text-xs leading-relaxed text-amber-100/90"
            >
              {warning}
            </div>
          ))}
        </>
      )}

      {!isFanSimple && trust && trust.level !== "verified" && (
        <div className="mb-4 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2.5 text-xs leading-relaxed text-amber-100/90">
          {trust.level === "unverified"
            ? "This token is not fully verified. High rug-pull risk — avoid large buys."
            : "Safeguards are still being finalized. Double-check the safety checklist above before buying."}
        </div>
      )}

      {isFanSimple && trust && trust.level === "unverified" && side === "buy" && (
        <div className="mb-4 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2.5 text-xs leading-relaxed text-rose-200">
          Fans can only stack verified artist launches. This coin isn&apos;t verified on GroundCover.
        </div>
      )}

      <div className="mb-3 flex items-center justify-between rounded-lg border border-zinc-800/40 bg-zinc-900/30 px-3 py-2 text-xs">
        <span className="text-zinc-500">Balance</span>
        <span className="font-mono text-zinc-200">
          {side === "buy"
            ? formatBalance(solBalance, "SOL")
            : formatBalance(tokenBalance, token.symbol)}
        </span>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2 rounded-lg border border-zinc-800/50 p-1">
        {(["buy", "sell"] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setSide(value)}
            className={cn(
              "rounded-md py-2 text-sm font-medium transition",
              side === value
                ? value === "buy"
                  ? "bg-zinc-800/60 text-zinc-300"
                  : "bg-zinc-800 text-zinc-300"
                : "text-zinc-500 hover:text-zinc-300",
            )}
          >
            {isFanSimple ? fanSideLabel(value) : value}
          </button>
        ))}
      </div>

      {showFirstBuyHint && (
        <p className="mb-3 rounded-lg border border-sky-500/20 bg-sky-500/5 px-3 py-2 text-xs leading-relaxed text-sky-100/90">
          Most fans start with <strong className="font-medium">0.05–0.25 SOL</strong> — small
          support money, not your whole wallet.
        </p>
      )}

      {isFanSimple && side === "sell" && (
        <div className="mb-3">
          <FanStackExitHint symbol={token.symbol} poolAddress={token.poolAddress} variant="banner" />
        </div>
      )}

      <div className="mb-2 flex items-center justify-between">
        <label className="text-xs uppercase tracking-wide text-zinc-500">
          {side === "buy"
            ? isFanSimple
              ? "Stack amount (SOL)"
              : "Pay (SOL)"
            : isFanSimple
              ? `Cash out (${token.symbol})`
              : `Sell (${token.symbol})`}
        </label>
        {!(isFanSimple && showFirstBuyHint) && (
          <button
            type="button"
            onClick={setMaxAmount}
            className="text-xs text-zinc-400 hover:text-zinc-300"
          >
            Max
          </button>
        )}
      </div>

      {side === "buy" ? (
        <div className="mb-3 flex flex-wrap gap-2">
          {quickBuyAmounts.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setAmount(value)}
              className={cn(
                "rounded-md border px-2.5 py-1 text-xs font-medium transition",
                amount === value
                  ? "border-zinc-600/50 bg-zinc-800/60 text-zinc-200"
                  : "border-zinc-800/50 text-zinc-500 hover:text-zinc-300",
              )}
            >
              {value} SOL
            </button>
          ))}
        </div>
      ) : (
        <div className="mb-3 flex flex-wrap gap-2">
          {sellPercentages.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setSellPercent(value)}
              className="rounded-md border border-zinc-800/50 px-2.5 py-1 text-xs text-zinc-500 hover:text-zinc-300"
            >
              {value}%
            </button>
          ))}
        </div>
      )}

      <input
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
        inputMode="decimal"
        className="mb-4 w-full rounded-lg border border-zinc-800/50 bg-zinc-900/70 px-3 py-2.5 font-mono text-sm text-zinc-100 outline-none focus:border-zinc-500/60"
      />

      {!isFanSimple && (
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
      )}

      <div className="mb-4 space-y-2 rounded-lg border border-zinc-800/40 bg-zinc-900/30 p-3 text-xs">
        <div className="flex justify-between text-zinc-400">
          <span>You receive</span>
          <span className="font-mono text-zinc-200">
            {loadingQuote
              ? "..."
              : estimatedOutput != null
                ? estimatedOutput.toFixed(6)
                : "0"}{" "}
            {side === "buy" ? token.symbol : "SOL"}
          </span>
        </div>
        <div className="flex justify-between text-zinc-400">
          <span>{isFanSimple ? "Market move on this trade" : "Price impact"}</span>
          <span
            className={cn(
              "font-mono",
              quote && fanGuardrails && quote.priceImpactPct > (marketMode === "chart" ? 3 : 1.5)
                ? "text-rose-300"
                : "text-zinc-200",
            )}
          >
            {quote ? `${quote.priceImpactPct.toFixed(2)}%` : "0%"}
          </span>
        </div>
        {isFanSimple && (
          <p className="text-[10px] leading-relaxed text-zinc-500">
            High impact usually means degens moved the pool — we block trades that would hurt fans.
          </p>
        )}
        {!isFanSimple && (
          <>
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
          </>
        )}
        {isFanSimple && (
          <div className="flex justify-between text-zinc-500">
            <span>Fan slippage cap</span>
            <span className="font-mono text-zinc-400">{fanSlippagePct}%</span>
          </div>
        )}
      </div>

      {error && (
        <p className="mb-3 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {error}
        </p>
      )}

      {status && (
        <p className="mb-3 rounded-lg border border-zinc-700/40 bg-zinc-800/50 px-3 py-2 text-xs text-zinc-300">
          {status}
        </p>
      )}

      <button
        type="button"
        onClick={executeSwap}
        disabled={
          swapDisabled ||
          !quote ||
          swapping ||
          loadingQuote ||
          parseNumber(amount) <= 0 ||
          (buyDisabled && side === "buy") ||
          (insiderGuardrails != null && !insiderGuardrails.canProceed) ||
          (fanGuardrails != null && !fanGuardrails.canProceed)
        }
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-200 py-3 text-sm font-semibold text-black transition hover:bg-zinc-300 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {(swapping || loadingQuote) && <Loader2 className="h-4 w-4 animate-spin" />}
        {!connected
          ? "Connect wallet to stack"
          : side === "buy"
            ? isFanSimple
              ? fanBuyButtonLabel(token.symbol)
              : `Buy ${token.symbol}`
            : isFanSimple
              ? fanSellButtonLabel(token.symbol)
              : `Sell ${token.symbol}`}
      </button>

      <FanSellConfirmDialog
        open={sellConfirmOpen}
        symbol={token.symbol}
        amountLabel={`${amount} ${token.symbol}`}
        onConfirm={() => void runSwap()}
        onCancel={() => setSellConfirmOpen(false)}
      />
    </>
  );

  if (embedded) return content;

  return (
    <div className="rounded-xl border border-zinc-800/40 bg-[#181818] p-4">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-zinc-100">Quick Swap</h3>
      </div>
      {content}
    </div>
  );
}

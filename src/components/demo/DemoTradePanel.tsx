"use client";

import { useEffect, useState } from "react";
import { ArrowDownUp, Loader2, RefreshCw, Wallet } from "lucide-react";
import {
  demoBuy,
  demoSell,
  loadDemoPortfolio,
  refillDemoSol,
  resetDemoPortfolio,
  saveDemoPortfolio,
  DEMO_PORTFOLIO_CHANGED_EVENT,
  type DemoPortfolio,
} from "@/lib/demo/portfolio";
import type { DemoTradeImpact } from "@/lib/demo/market";
import { recordTrade } from "@/lib/trades/history";
import { markPracticeTradeCompleted } from "@/lib/experience/market-modes";
import { parseNumber } from "@/lib/format";
import { useSettings } from "@/lib/settings/context";
import { cn } from "@/lib/utils";

const SELL_PCT = [25, 50, 100] as const;

interface DemoTradePanelProps {
  priceUsd: number;
  onTrade?: (trade: DemoTradeImpact) => void;
  compact?: boolean;
}

type Tab = "swap" | "deposit";

export function DemoTradePanel({ priceUsd, onTrade, compact = false }: DemoTradePanelProps) {
  const { settings } = useSettings();
  const quickBuy = settings.buyOrderPresets;
  const [tab, setTab] = useState<Tab>("swap");
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [amount, setAmount] = useState("0.25");
  const [portfolio, setPortfolio] = useState<DemoPortfolio | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setPortfolio(loadDemoPortfolio());
    const refreshPortfolio = () => setPortfolio(loadDemoPortfolio());
    window.addEventListener(DEMO_PORTFOLIO_CHANGED_EVENT, refreshPortfolio);
    window.addEventListener("storage", refreshPortfolio);
    return () => {
      window.removeEventListener(DEMO_PORTFOLIO_CHANGED_EVENT, refreshPortfolio);
      window.removeEventListener("storage", refreshPortfolio);
    };
  }, []);

  const refresh = () => setPortfolio(loadDemoPortfolio());

  const execute = () => {
    if (!portfolio) return;
    setBusy(true);
    const parsed = parseNumber(amount);

    const next =
      side === "buy"
        ? demoBuy(portfolio, parsed, priceUsd)
        : demoSell(portfolio, parsed, priceUsd);

    if (!next) {
      setStatus("Not enough balance for this practice trade.");
      setBusy(false);
      return;
    }

    saveDemoPortfolio(next);
    setPortfolio(next);
    const estimatedOut =
      side === "buy"
        ? (parsed * 150) / priceUsd
        : (parsed * priceUsd) / 150;
    recordTrade({
      mint: "DEMO111111111111111111111111111111111111111",
      symbol: "DEMO",
      name: "GroundCover Demo",
      poolAddress: "DEMOPOOL11111111111111111111111111111111111",
      side,
      amountIn: parsed,
      amountOut: estimatedOut,
      unitIn: side === "buy" ? "SOL" : "DEMO",
      unitOut: side === "buy" ? "DEMO" : "SOL",
      priceUsd,
      practice: true,
    });
    markPracticeTradeCompleted();
    setStatus(
      side === "buy"
        ? `Practice buy — ${parsed.toFixed(4)} SOL → ${estimatedOut.toFixed(0)} DEMO`
        : `Practice sell — ${parsed.toFixed(0)} DEMO → ${estimatedOut.toFixed(4)} SOL`,
    );
    onTrade?.({ side, amountIn: parsed, amountOut: estimatedOut });
    setBusy(false);
  };

  const setMax = () => {
    if (!portfolio) return;
    if (side === "buy") {
      setAmount(Math.max(portfolio.sol - 0.01, 0).toFixed(4));
    } else {
      setAmount(portfolio.demoTokens === 0 ? "0" : portfolio.demoTokens.toFixed(0));
    }
  };

  const setPct = (pct: number) => {
    if (!portfolio) return;
    const value = (portfolio.demoTokens * pct) / 100;
    setAmount(value === 0 ? "0" : value.toFixed(0));
  };

  const estimated =
    side === "buy"
      ? (parseNumber(amount) * 150) / priceUsd
      : (parseNumber(amount) * priceUsd) / 150;

  const practiceSol = portfolio?.sol ?? 0;
  const practiceDemo = portfolio?.demoTokens ?? 0;
  const sellBlocked = side === "sell" && practiceDemo <= 0;
  const buyBlocked = side === "buy" && practiceSol <= 0;
  const parsedAmount = parseNumber(amount);
  const tradeBlocked = sellBlocked || buyBlocked || parsedAmount <= 0;

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden",
        compact
          ? "h-auto shrink-0 p-2.5"
          : "h-full max-h-full rounded-lg border border-purple-900/25 bg-[#0a0a0f] p-2.5",
      )}
    >
      {compact ? (
        <div className="flex flex-col gap-2">
          <div className="rounded-md border border-sky-500/20 bg-sky-500/10 px-2 py-1.5 text-[10px] leading-snug text-sky-100/90">
            Practice mode — fake SOL &amp; DEMO. No wallet needed.
          </div>

          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-zinc-100">Trade</h3>
            <button
              type="button"
              onClick={() => {
                resetDemoPortfolio();
                refresh();
                setStatus("Reset to 10 SOL.");
              }}
              className="inline-flex items-center gap-1 text-[10px] text-zinc-500 hover:text-zinc-300"
            >
              <RefreshCw className="h-3 w-3" />
              Reset
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-md border border-purple-900/30 p-0.5">
            {(
              [
                { id: "swap" as const, label: "Swap", icon: ArrowDownUp },
                { id: "deposit" as const, label: "Deposit", icon: Wallet },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={cn(
                  "inline-flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-medium transition",
                  tab === id
                    ? "bg-violet-500/15 text-violet-300"
                    : "text-zinc-500 hover:text-zinc-300",
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          {tab === "deposit" ? (
            <div className="space-y-2">
              <div className="rounded-md border border-purple-900/25 bg-zinc-900/30 p-3">
                <p className="text-xs text-zinc-500">Practice SOL balance</p>
                <p className="mt-1 font-mono text-lg text-zinc-100">
                  {(portfolio?.sol ?? 0).toFixed(4)} SOL
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  refillDemoSol();
                  refresh();
                  setStatus("Refilled practice SOL to 10.");
                }}
                className="w-full rounded-md border border-violet-500/30 bg-violet-500/10 py-2 text-xs text-violet-200 hover:bg-violet-500/20"
              >
                Refill to 10 SOL
              </button>
              <p className="text-[10px] leading-snug text-zinc-500">
                Refill only tops up practice SOL. Your DEMO balance stays put. Use the Swap tab to
                buy and sell coins.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="rounded-md border border-purple-900/25 bg-zinc-900/30 px-2 py-1.5 text-[10px]">
                <div className="flex justify-between text-zinc-500">
                  <span>Practice SOL</span>
                  <span className="font-mono text-zinc-200">{practiceSol.toFixed(4)}</span>
                </div>
                <div className="mt-1 flex justify-between text-zinc-500">
                  <span>DEMO coins</span>
                  <span className="font-mono text-zinc-200">{practiceDemo.toFixed(0)}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1 rounded-md border border-purple-900/30 p-0.5">
                {(["buy", "sell"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setSide(value)}
                    className={cn(
                      "rounded-md py-1.5 text-xs font-medium capitalize transition",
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

              <div className="flex items-center justify-between">
                <label className="text-[10px] uppercase tracking-wide text-zinc-500">
                  {side === "buy" ? "Pay (practice SOL)" : "Sell (DEMO coins)"}
                </label>
                <button
                  type="button"
                  onClick={setMax}
                  className="text-[10px] text-violet-400 hover:text-violet-300"
                >
                  Max
                </button>
              </div>

              {side === "buy" ? (
                <div className="grid grid-cols-4 gap-1">
                  {quickBuy.map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setAmount(value)}
                      className="rounded-md border border-purple-900/30 px-1 py-1 text-[10px] text-zinc-500 hover:text-zinc-300"
                    >
                      {value} SOL
                    </button>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1">
                  {SELL_PCT.map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setPct(value)}
                      className="rounded-md border border-purple-900/30 py-1 text-[10px] text-zinc-500 hover:text-zinc-300"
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
                className="w-full rounded-md border border-purple-900/30 bg-zinc-900/70 px-2 py-2 font-mono text-sm text-zinc-100 outline-none focus:border-violet-500/50"
              />

              <div className="space-y-0.5 rounded-md border border-purple-900/25 bg-zinc-900/30 px-2 py-1.5 text-[11px]">
                <div className="flex justify-between text-zinc-400">
                  <span>You receive</span>
                  <span className="font-mono text-zinc-200">
                    {Number.isFinite(estimated) ? estimated.toFixed(0) : "0"}{" "}
                    {side === "buy" ? "DEMO" : "SOL"}
                  </span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Demo price</span>
                  <span className="font-mono text-zinc-200">${priceUsd.toFixed(6)}</span>
                </div>
              </div>

              {buyBlocked && (
                <p className="rounded-md border border-amber-500/20 bg-amber-500/10 px-2 py-1.5 text-[10px] text-amber-200">
                  Out of practice SOL. Open the Deposit tab and tap Refill, or hit Reset above.
                </p>
              )}

              {sellBlocked && (
                <p className="rounded-md border border-amber-500/20 bg-amber-500/10 px-2 py-1.5 text-[10px] text-amber-200">
                  You need DEMO coins before you can sell. Switch to Buy and swap some practice SOL
                  first.
                </p>
              )}

              {status && (
                <p className="rounded-md border border-violet-500/20 bg-violet-500/10 px-2 py-1.5 text-[10px] text-violet-300">
                  {status}
                </p>
              )}

              <button
                type="button"
                onClick={execute}
                disabled={busy || tradeBlocked}
                className="flex w-full items-center justify-center gap-1.5 rounded-md bg-violet-500 py-2.5 text-xs font-semibold text-black transition hover:bg-violet-400 disabled:opacity-50"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {side === "buy" ? "Buy DEMO" : "Sell DEMO"}
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
      <div
        className={cn(
          "rounded-md border border-sky-500/20 bg-sky-500/10 px-2 text-[9px] leading-snug text-sky-100/90",
          "mb-2 py-1",
        )}
      >
        Practice mode — no wallet needed
      </div>

      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-zinc-100">Trade</h3>
        <button
          type="button"
          onClick={() => {
            resetDemoPortfolio();
            refresh();
            setStatus("Practice wallet reset to 10 SOL.");
          }}
          className="inline-flex items-center gap-1 text-[10px] text-zinc-500 hover:text-zinc-300"
        >
          <RefreshCw className="h-3 w-3" />
          Reset
        </button>
      </div>

      <div className="mb-2 grid grid-cols-2 gap-1 rounded-md border border-purple-900/30 p-0.5">
        {(
          [
            { id: "swap" as const, label: "Swap", icon: ArrowDownUp },
            { id: "deposit" as const, label: "Deposit", icon: Wallet },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              "inline-flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-medium transition",
              tab === id
                ? "bg-violet-500/15 text-violet-300"
                : "text-zinc-500 hover:text-zinc-300",
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === "deposit" ? (
        <div className="space-y-3 text-sm">
          <div className="rounded-lg border border-purple-900/25 bg-zinc-900/30 p-3">
            <p className="text-xs text-zinc-500">Practice SOL balance</p>
            <p className="mt-1 font-mono text-xl text-zinc-100">
              {(portfolio?.sol ?? 0).toFixed(4)} SOL
            </p>
          </div>
          <p className="text-xs leading-relaxed text-zinc-500">
            Practice money only — not your real Phantom wallet. Refill tops up fake SOL. Use the Swap
            tab to buy and sell DEMO coins.
          </p>
          <button
            type="button"
            onClick={() => {
              refillDemoSol();
              refresh();
              setStatus("Refilled practice SOL to 10.");
            }}
            className="w-full rounded-lg border border-violet-500/30 bg-violet-500/10 py-2.5 text-sm text-violet-200 hover:bg-violet-500/20"
          >
            Refill to 10 SOL
          </button>
        </div>
      ) : (
        <>
          <div className="mb-2 rounded-md border border-purple-900/25 bg-zinc-900/30 px-2 py-1.5 text-[10px]">
            <div className="flex justify-between text-zinc-500">
              <span>Practice SOL</span>
              <span className="font-mono text-zinc-200">{practiceSol.toFixed(4)}</span>
            </div>
            <div className="mt-1 flex justify-between text-zinc-500">
              <span>DEMO coins</span>
              <span className="font-mono text-zinc-200">{practiceDemo.toFixed(0)}</span>
            </div>
          </div>

          <div className="mb-2 grid grid-cols-2 gap-1 rounded-md border border-purple-900/30 p-0.5">
            {(["buy", "sell"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setSide(value)}
                className={cn(
                  "rounded-md py-1.5 text-xs font-medium capitalize transition",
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

          <div className="mb-2 flex items-center justify-between">
            <label className="text-xs uppercase tracking-wide text-zinc-500">
              {side === "buy" ? "Pay (practice SOL)" : "Sell (DEMO coins)"}
            </label>
            <button
              type="button"
              onClick={setMax}
              className="text-xs text-violet-400 hover:text-violet-300"
            >
              Max
            </button>
          </div>

          {side === "buy" ? (
            <div className="mb-2 flex flex-wrap gap-1">
              {quickBuy.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setAmount(value)}
                  className="rounded-md border border-purple-900/30 px-2.5 py-1 text-xs text-zinc-500 hover:text-zinc-300"
                >
                  {value} SOL
                </button>
              ))}
            </div>
          ) : (
            <div className="mb-2 flex flex-wrap gap-1">
              {SELL_PCT.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPct(value)}
                  className="rounded-md border border-purple-900/30 px-2.5 py-1 text-xs text-zinc-500 hover:text-zinc-300"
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
            className="mb-1 w-full rounded-md border border-purple-900/30 bg-zinc-900/70 px-2 py-1.5 text-sm font-mono text-zinc-100 outline-none focus:border-violet-500/50"
          />

          <div className="mb-2 space-y-0.5 rounded-md border border-purple-900/25 bg-zinc-900/30 p-1.5 text-[11px]">
            <div className="flex justify-between text-zinc-400">
              <span>You receive</span>
              <span className="font-mono text-zinc-200">
                {Number.isFinite(estimated) ? estimated.toFixed(0) : "0"}{" "}
                {side === "buy" ? "DEMO" : "SOL"}
              </span>
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>Demo price</span>
              <span className="font-mono text-zinc-200">${priceUsd.toFixed(6)}</span>
            </div>
          </div>

          {sellBlocked && (
            <p className="mb-3 rounded-md border border-amber-500/20 bg-amber-500/10 px-2 py-2 text-xs text-amber-200">
              You need DEMO coins before you can sell. Switch to Buy and swap some practice SOL
              first.
            </p>
          )}

          {status && (
            <p className="mb-3 rounded-md border border-violet-500/20 bg-violet-500/10 px-2 py-2 text-xs text-violet-300">
              {status}
            </p>
          )}

          <button
            type="button"
            onClick={execute}
            disabled={busy || tradeBlocked}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-violet-500 py-2 text-xs font-semibold text-black transition hover:bg-violet-400 disabled:opacity-50"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {side === "buy" ? "Buy DEMO" : "Sell DEMO"}
          </button>
        </>
      )}
        </>
      )}
    </div>
  );
}

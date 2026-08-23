"use client";

import { useEffect, useState } from "react";
import { ArrowDownUp, Loader2, RefreshCw, Wallet } from "lucide-react";
import {
  demoBuy,
  demoSell,
  loadDemoPortfolio,
  resetDemoPortfolio,
  saveDemoPortfolio,
  type DemoPortfolio,
} from "@/lib/demo/portfolio";
import { recordTrade } from "@/lib/trades/history";
import { parseNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

const QUICK_BUY = ["0.1", "0.25", "0.5", "1"] as const;
const SELL_PCT = [25, 50, 100] as const;

interface DemoTradePanelProps {
  priceUsd: number;
  onTrade?: () => void;
  compact?: boolean;
}

type Tab = "swap" | "deposit";

export function DemoTradePanel({ priceUsd, onTrade, compact = false }: DemoTradePanelProps) {
  const [tab, setTab] = useState<Tab>("swap");
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [amount, setAmount] = useState("0.25");
  const [portfolio, setPortfolio] = useState<DemoPortfolio | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setPortfolio(loadDemoPortfolio());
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
    setStatus(
      side === "buy"
        ? `Practice buy — ${parsed.toFixed(4)} SOL → DEMO`
        : `Practice sell — ${parsed.toFixed(0)} DEMO → SOL`,
    );
    onTrade?.();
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

  return (
    <div
      className={cn(
        "h-full overflow-hidden rounded-lg border border-purple-900/25 bg-[#0a0a0f]",
        compact ? "p-2" : "p-2.5",
      )}
    >
      <div
        className={cn(
          "rounded-md border border-sky-500/20 bg-sky-500/10 px-2 text-[9px] leading-snug text-sky-100/90",
          compact ? "mb-1.5 py-0.5" : "mb-2 py-1",
        )}
      >
        Practice mode — no wallet needed
      </div>

      <div className={cn("flex items-center justify-between", compact ? "mb-1" : "mb-2")}>
        <h3 className={cn("font-semibold text-zinc-100", compact ? "text-xs" : "text-sm")}>Trade</h3>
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

      <div className={cn("grid grid-cols-2 gap-1 rounded-md border border-purple-900/30 p-0.5", compact ? "mb-1" : "mb-2")}>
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
              "inline-flex items-center justify-center gap-1 rounded-md font-medium transition",
              compact ? "py-1 text-[10px]" : "py-1.5 text-xs",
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
            Demo deposit = your practice stack. Hit Reset to refill 10 SOL, then swap into DEMO on
            the Swap tab.
          </p>
          <button
            type="button"
            onClick={() => {
              resetDemoPortfolio();
              refresh();
              setStatus("Deposited 10 practice SOL.");
            }}
            className="w-full rounded-lg border border-violet-500/30 bg-violet-500/10 py-2.5 text-sm text-violet-200 hover:bg-violet-500/20"
          >
            Refill 10 SOL
          </button>
        </div>
      ) : (
        <>
          <div className={cn("flex items-center justify-between rounded-md border border-purple-900/25 bg-zinc-900/30 px-2 text-[10px]", compact ? "mb-1 py-1" : "mb-2 py-1.5")}>
            <span className="text-zinc-500">Balance</span>
            <span className="font-mono text-zinc-200">
              {side === "buy"
                ? `${(portfolio?.sol ?? 0).toFixed(4)} SOL`
                : `${(portfolio?.demoTokens ?? 0).toFixed(0)} DEMO`}
            </span>
          </div>

          <div className={cn("grid grid-cols-2 gap-1 rounded-md border border-purple-900/30 p-0.5", compact ? "mb-1" : "mb-2")}>
            {(["buy", "sell"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setSide(value)}
                className={cn(
                  "rounded-md font-medium capitalize transition",
                  compact ? "py-1 text-[10px]" : "py-1.5 text-xs",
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

          <div className={cn("flex items-center justify-between", compact ? "mb-1" : "mb-2")}>
            <label className={cn("uppercase tracking-wide text-zinc-500", compact ? "text-[9px]" : "text-xs")}>
              {side === "buy" ? "Pay (SOL)" : "Sell (DEMO)"}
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
            <div className={cn("flex flex-wrap gap-1", compact ? "mb-1" : "mb-2")}>
              {QUICK_BUY.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setAmount(value)}
                  className={cn(
                    "rounded-md border border-purple-900/30 text-zinc-500 hover:text-zinc-300",
                    compact ? "px-1.5 py-0.5 text-[9px]" : "px-2.5 py-1 text-xs",
                  )}
                >
                  {value} SOL
                </button>
              ))}
            </div>
          ) : (
            <div className={cn("flex flex-wrap gap-1", compact ? "mb-1" : "mb-2")}>
              {SELL_PCT.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPct(value)}
                  className={cn(
                    "rounded-md border border-purple-900/30 text-zinc-500 hover:text-zinc-300",
                    compact ? "px-1.5 py-0.5 text-[9px]" : "px-2.5 py-1 text-xs",
                  )}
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
            className={cn(
              "mb-1 w-full rounded-md border border-purple-900/30 bg-zinc-900/70 px-2 font-mono text-zinc-100 outline-none focus:border-violet-500/50",
              compact ? "py-1 text-xs" : "py-1.5 text-sm",
            )}
          />

          <div className={cn("space-y-0.5 rounded-md border border-purple-900/25 bg-zinc-900/30 p-1.5", compact ? "mb-1 text-[10px]" : "mb-2 text-[11px]")}>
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

          {status && (
            <p className={cn("rounded-md border border-violet-500/20 bg-violet-500/10 px-2 text-violet-300", compact ? "mb-1 py-0.5 text-[9px]" : "mb-3 py-2 text-xs")}>
              {status}
            </p>
          )}

          <button
            type="button"
            onClick={execute}
            disabled={busy || parseNumber(amount) <= 0}
            className={cn(
              "flex w-full items-center justify-center gap-2 rounded-md bg-violet-500 font-semibold text-black transition hover:bg-violet-400 disabled:opacity-50",
              compact ? "py-1.5 text-[11px]" : "py-2 text-xs",
            )}
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {side === "buy" ? "Buy DEMO" : "Sell DEMO"}
          </button>
        </>
      )}
    </div>
  );
}

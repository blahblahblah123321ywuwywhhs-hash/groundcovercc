"use client";

interface FanSellConfirmDialogProps {
  open: boolean;
  symbol: string;
  amountLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function FanSellConfirmDialog({
  open,
  symbol,
  amountLabel,
  onConfirm,
  onCancel,
}: FanSellConfirmDialogProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center">
      <div
        className="w-full max-w-md rounded-xl border border-purple-900/40 bg-[#0a0a0f] p-5 shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="fan-sell-confirm-title"
      >
        <h3 id="fan-sell-confirm-title" className="text-base font-semibold text-zinc-100">
          Cash out {symbol}?
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-zinc-400">
          You&apos;re about to sell <span className="font-mono text-zinc-200">{amountLabel}</span>.
          Red days and big sells can feel like getting scammed — but it&apos;s usually just market
          noise. Most fans hold through cooling-off days.
        </p>
        <p className="mt-3 text-xs text-zinc-500">
          Only continue if you need the SOL now, not because the chart spooked you.
        </p>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-lg border border-purple-900/40 py-2.5 text-sm font-medium text-zinc-300 hover:bg-zinc-900"
          >
            Keep stacking
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 rounded-lg bg-zinc-700 py-2.5 text-sm font-semibold text-zinc-100 hover:bg-zinc-600"
          >
            Cash out anyway
          </button>
        </div>
      </div>
    </div>
  );
}

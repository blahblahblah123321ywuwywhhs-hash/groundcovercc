"use client";

import { cn } from "@/lib/utils";

interface MetricCheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  /** Sidebar nav uses ring circles; metric toggles use plain squares. */
  indicator?: "square" | "circle";
}

function CircleIndicator({ checked, disabled }: { checked: boolean; disabled?: boolean }) {
  if (!checked) {
    return (
      <span
        aria-hidden
        className="box-border h-[18px] w-[18px] shrink-0 rounded-full border-2 border-zinc-500 bg-transparent"
      />
    );
  }

  if (disabled) {
    return (
      <span
        aria-hidden
        className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-zinc-600 p-[3px]"
      >
        <span className="h-full w-full rounded-full bg-zinc-400" />
      </span>
    );
  }

  /* Swapped from reference ring: dark outer band, white inner fill. */
  return (
    <span
      aria-hidden
      className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-zinc-950 p-[3px] ring-1 ring-zinc-800"
    >
      <span className="h-full w-full rounded-full bg-white" />
    </span>
  );
}

export function MetricCheckbox({
  label,
  checked,
  onChange,
  disabled = false,
  indicator = "square",
}: MetricCheckboxProps) {
  const isCircle = indicator === "circle";

  return (
    <label
      className={cn(
        "flex items-center gap-3 rounded-lg border px-3 py-2.5 transition",
        disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
        checked
          ? "border-zinc-600/50 bg-zinc-800/50"
          : "border-zinc-800/40 bg-zinc-900/40 hover:border-zinc-800/50",
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="sr-only"
      />
      {isCircle ? (
        <CircleIndicator checked={checked} disabled={disabled} />
      ) : (
        <span
          aria-hidden
          className={cn(
            "h-4 w-4 shrink-0 rounded-sm border transition",
            checked
              ? "border-zinc-400 bg-zinc-300/90"
              : "border-zinc-700/50 bg-zinc-950",
          )}
        />
      )}
      <span
        className={cn(
          "text-xs leading-snug",
          checked ? "text-zinc-200" : "text-zinc-400",
        )}
      >
        {label}
      </span>
    </label>
  );
}

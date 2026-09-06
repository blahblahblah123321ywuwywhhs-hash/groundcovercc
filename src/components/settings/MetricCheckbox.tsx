"use client";

import { cn } from "@/lib/utils";

interface MetricCheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  /** Sidebar nav uses filled circles; metric toggles use plain squares. */
  indicator?: "square" | "circle";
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
      <span
        className={cn(
          "shrink-0 border transition",
          isCircle ? "h-4 w-4 rounded-full" : "h-4 w-4 rounded-sm",
          checked
            ? isCircle
              ? "border-white bg-white"
              : "border-zinc-400 bg-zinc-300/90"
            : isCircle
              ? "border-zinc-600 bg-transparent"
              : "border-zinc-700/50 bg-zinc-950",
        )}
      />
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

"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface MetricCheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function MetricCheckbox({ label, checked, onChange, disabled = false }: MetricCheckboxProps) {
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
          "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition",
          checked
            ? "border-zinc-400 bg-zinc-200 text-black"
            : "border-zinc-700/50 bg-zinc-950",
        )}
      >
        {checked && <Check className="h-3 w-3 stroke-[3]" />}
      </span>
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

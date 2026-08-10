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
          ? "border-violet-500/30 bg-violet-500/10"
          : "border-purple-900/20 bg-zinc-900/40 hover:border-purple-900/35",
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
            ? "border-violet-400 bg-violet-500 text-black"
            : "border-purple-900/40 bg-zinc-950",
        )}
      >
        {checked && <Check className="h-3 w-3 stroke-[3]" />}
      </span>
      <span
        className={cn(
          "text-xs leading-snug",
          checked ? "text-violet-200" : "text-zinc-400",
        )}
      >
        {label}
      </span>
    </label>
  );
}

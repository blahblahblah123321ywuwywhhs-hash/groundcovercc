"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface BubbleFilterDropdownProps<T extends string> {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (value: T) => void;
  align?: "left" | "right";
  compact?: boolean;
}

export function BubbleFilterDropdown<T extends string>({
  label,
  value,
  options,
  onChange,
  align = "left",
  compact = false,
}: BubbleFilterDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.id === value)?.label ?? options[0]?.label;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "inline-flex items-center gap-2 rounded-full bg-zinc-900/70 text-zinc-200 transition hover:bg-zinc-800/80",
          compact ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm",
        )}
      >
        <span className="text-zinc-500">{label}</span>
        <span className="max-w-[7rem] truncate">{selected}</span>
        <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 text-zinc-500 transition", open && "rotate-180")} />
      </button>
      {open && (
        <div
          className={cn(
            "absolute top-full z-30 mt-2 max-h-64 min-w-[11rem] overflow-y-auto rounded-xl bg-zinc-900 py-1 shadow-xl shadow-black/40",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => {
                onChange(option.id);
                setOpen(false);
              }}
              className={cn(
                "block w-full px-3 py-2 text-left text-sm hover:bg-zinc-800/80",
                value === option.id ? "text-zinc-100" : "text-zinc-400",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

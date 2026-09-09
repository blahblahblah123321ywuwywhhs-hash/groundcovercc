"use client";

import { Moon, Sun } from "lucide-react";
import { useSettings } from "@/lib/settings/context";
import { cn } from "@/lib/utils";

interface AppearanceModeToggleProps {
  className?: string;
}

export function AppearanceModeToggle({ className }: AppearanceModeToggleProps) {
  const { settings, updateSettings } = useSettings();
  const isDark = settings.chartTheme !== "light";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={() => updateSettings({ chartTheme: isDark ? "light" : "dark" })}
      className={cn(
        "relative h-6 w-11 shrink-0 overflow-hidden rounded-full border p-0.5 transition-[background-color,border-color] duration-300",
        isDark
          ? "border-zinc-700/80 bg-zinc-900"
          : "border-zinc-300 bg-zinc-200",
        className,
      )}
    >
      <Sun
        className={cn(
          "pointer-events-none absolute left-1 top-1/2 h-3 w-3 -translate-y-1/2",
          isDark ? "text-amber-300/80" : "text-amber-500",
        )}
      />
      <Moon
        className={cn(
          "pointer-events-none absolute right-1 top-1/2 h-3 w-3 -translate-y-1/2",
          isDark ? "text-sky-300/85" : "text-sky-500/45",
        )}
      />
      <span
        aria-hidden
        className={cn(
          "block h-5 w-5 rounded-full bg-white shadow-sm ring-1 ring-black/5 transition-transform duration-300 ease-out",
          isDark ? "translate-x-5" : "translate-x-0",
        )}
      />
    </button>
  );
}

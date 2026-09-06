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
        "relative h-7 w-[3.35rem] shrink-0 rounded-full border transition-[background-color,border-color,box-shadow] duration-300",
        isDark
          ? "border-zinc-700/80 bg-zinc-900 shadow-inner shadow-black/30"
          : "border-zinc-300 bg-zinc-100 shadow-inner shadow-zinc-300/40",
        className,
      )}
    >
      <Sun
        className={cn(
          "pointer-events-none absolute left-1.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 transition-opacity",
          isDark ? "text-amber-300/70 opacity-100" : "text-amber-500 opacity-100",
        )}
      />
      <Moon
        className={cn(
          "pointer-events-none absolute right-1.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 transition-opacity",
          isDark ? "text-zinc-300 opacity-100" : "text-zinc-400/70 opacity-100",
        )}
      />
      <span
        aria-hidden
        className={cn(
          "absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-md ring-1 ring-black/5 transition-transform duration-300 ease-out",
          isDark ? "translate-x-[1.4rem]" : "translate-x-0.5",
        )}
      />
    </button>
  );
}

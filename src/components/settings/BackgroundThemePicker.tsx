"use client";

import {
  BACKGROUND_THEME_OPTIONS,
  DEFAULT_CUSTOM_BACKGROUND_COLOR,
  type BackgroundThemeId,
} from "@/lib/settings/background-themes";
import { cn } from "@/lib/utils";

interface BackgroundThemePickerProps {
  themeId: BackgroundThemeId;
  customColor: string;
  onThemeChange: (themeId: BackgroundThemeId) => void;
  onCustomColorChange: (hexWithoutHash: string) => void;
}

export function BackgroundThemePicker({
  themeId,
  customColor,
  onThemeChange,
  onCustomColorChange,
}: BackgroundThemePickerProps) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-zinc-300">Background theme</p>
      <p className="text-xs text-zinc-600">
        Changes page and card backgrounds across GroundCover on this device.
      </p>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {BACKGROUND_THEME_OPTIONS.map((option) => {
          const selected = themeId === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onThemeChange(option.id)}
              className={cn(
                "rounded-xl border p-3 text-left transition",
                selected
                  ? "border-violet-500/50 bg-violet-500/10"
                  : "border-purple-900/25 bg-zinc-900/30 hover:border-violet-500/30",
              )}
            >
              <span
                className="mb-2 flex h-10 overflow-hidden rounded-lg border border-white/5"
                aria-hidden
              >
                <span className="flex-1" style={{ backgroundColor: option.colors.background }} />
                <span className="w-1/3" style={{ backgroundColor: option.colors.panel }} />
              </span>
              <span className="block text-xs font-medium text-zinc-200">{option.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onThemeChange("custom")}
          className={cn(
            "rounded-xl border p-3 text-left transition",
            themeId === "custom"
              ? "border-violet-500/50 bg-violet-500/10"
              : "border-purple-900/25 bg-zinc-900/30 hover:border-violet-500/30",
          )}
        >
          <span
            className="mb-2 flex h-10 items-center justify-center rounded-lg border border-dashed border-purple-900/40 bg-zinc-900/60 text-[10px] uppercase tracking-wide text-zinc-500"
            style={
              themeId === "custom"
                ? {
                    background: `linear-gradient(135deg, #${customColor} 0%, #${customColor} 60%, var(--panel) 60%, var(--panel) 100%)`,
                  }
                : undefined
            }
          >
            Custom
          </span>
          <span className="block text-xs font-medium text-zinc-200">Custom color</span>
        </button>
      </div>

      {themeId === "custom" && (
        <label className="flex items-center justify-between gap-4 rounded-xl border border-purple-900/20 bg-zinc-900/30 px-4 py-3">
          <span className="text-sm text-zinc-300">Pick a color</span>
          <input
            type="color"
            value={`#${customColor.padStart(6, "0").slice(0, 6)}`}
            onChange={(event) => onCustomColorChange(event.target.value.replace(/^#/, ""))}
            className="h-10 w-14 cursor-pointer rounded-lg border border-purple-900/30 bg-transparent"
          />
        </label>
      )}

      <button
        type="button"
        onClick={() => {
          onThemeChange("groundcover");
          onCustomColorChange(DEFAULT_CUSTOM_BACKGROUND_COLOR);
        }}
        className="rounded-xl border border-purple-900/30 px-4 py-2.5 text-sm text-zinc-400 transition hover:border-violet-500/30 hover:text-violet-200"
      >
        Reset to default theme
      </button>
    </div>
  );
}

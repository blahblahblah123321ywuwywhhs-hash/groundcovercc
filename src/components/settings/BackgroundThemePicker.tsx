"use client";

import {
  BACKGROUND_THEME_OPTIONS,
  DEFAULT_CUSTOM_BACKGROUND_COLOR,
  DEFAULT_SURFACE_COLORS,
  SURFACE_COLOR_FIELDS,
  surfacesFromPageColor,
  type BackgroundThemeId,
  type SurfaceColorKey,
  type SurfaceColors,
} from "@/lib/settings/background-themes";
import { cn } from "@/lib/utils";

interface BackgroundThemePickerProps {
  themeId: BackgroundThemeId;
  customColor: string;
  surfaceColors: SurfaceColors;
  onThemeChange: (themeId: BackgroundThemeId) => void;
  onCustomColorChange: (hexWithoutHash: string) => void;
  onSurfaceColorsChange: (surfaces: SurfaceColors) => void;
}

export function BackgroundThemePicker({
  themeId,
  customColor,
  surfaceColors,
  onThemeChange,
  onCustomColorChange,
  onSurfaceColorsChange,
}: BackgroundThemePickerProps) {
  const updateSurface = (key: SurfaceColorKey, hexWithoutHash: string) => {
    onThemeChange("custom");
    onSurfaceColorsChange({
      ...surfaceColors,
      [key]: `#${hexWithoutHash.replace(/^#/, "").padStart(6, "0").slice(0, 6)}`,
    });
  };

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <p className="text-sm text-zinc-300">Background theme</p>
        <p className="text-xs text-zinc-600">Quick presets for the whole terminal.</p>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {BACKGROUND_THEME_OPTIONS.map((option) => {
            const selected = themeId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => {
                  onThemeChange(option.id);
                  onSurfaceColorsChange(option.surfaces);
                }}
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
                  <span className="w-1/4" style={{ backgroundColor: option.surfaces.sidebar }} />
                  <span className="w-1/4" style={{ backgroundColor: option.surfaces.page }} />
                  <span className="w-1/4" style={{ backgroundColor: option.surfaces.chart }} />
                  <span className="w-1/4" style={{ backgroundColor: option.surfaces.panel }} />
                </span>
                <span className="block text-xs font-medium text-zinc-200">{option.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              onThemeChange("custom");
              onSurfaceColorsChange(surfacesFromPageColor(customColor));
            }}
            className={cn(
              "rounded-xl border p-3 text-left transition",
              themeId === "custom"
                ? "border-violet-500/50 bg-violet-500/10"
                : "border-purple-900/25 bg-zinc-900/30 hover:border-violet-500/30",
            )}
          >
            <span className="mb-2 flex h-10 items-center justify-center rounded-lg border border-dashed border-purple-900/40 bg-zinc-900/60 text-[10px] uppercase tracking-wide text-zinc-500">
              Custom
            </span>
            <span className="block text-xs font-medium text-zinc-200">Custom mix</span>
          </button>
        </div>

        {themeId === "custom" && (
          <label className="flex items-center justify-between gap-4 rounded-xl border border-purple-900/20 bg-zinc-900/30 px-4 py-3">
            <span className="text-sm text-zinc-300">Base page color</span>
            <input
              type="color"
              value={`#${customColor.padStart(6, "0").slice(0, 6)}`}
              onChange={(event) => {
                const next = event.target.value.replace(/^#/, "");
                onCustomColorChange(next);
                onSurfaceColorsChange(surfacesFromPageColor(next));
              }}
              className="h-10 w-14 cursor-pointer rounded-lg border border-purple-900/30 bg-transparent"
            />
          </label>
        )}
      </div>

      <div className="space-y-3">
        <div>
          <p className="text-sm text-zinc-300">Surface colors</p>
          <p className="text-xs text-zinc-600">
            Color each black region independently — sidebar, chart, tables, and more.
          </p>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          {SURFACE_COLOR_FIELDS.map(({ key, label, hint }) => (
            <label
              key={key}
              className="flex items-center justify-between gap-3 rounded-xl border border-purple-900/20 bg-zinc-900/30 px-4 py-3"
            >
              <span>
                <span className="block text-sm text-zinc-300">{label}</span>
                <span className="mt-0.5 block text-[11px] text-zinc-600">{hint}</span>
              </span>
              <input
                type="color"
                value={surfaceColors[key]}
                onChange={(event) => updateSurface(key, event.target.value)}
                className="h-10 w-14 shrink-0 cursor-pointer rounded-lg border border-purple-900/30 bg-transparent"
              />
            </label>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          onThemeChange("groundcover");
          onCustomColorChange(DEFAULT_CUSTOM_BACKGROUND_COLOR);
          onSurfaceColorsChange({ ...DEFAULT_SURFACE_COLORS });
        }}
        className="rounded-xl border border-purple-900/30 px-4 py-2.5 text-sm text-zinc-400 transition hover:border-violet-500/30 hover:text-violet-200"
      >
        Reset all surfaces to default
      </button>
    </div>
  );
}

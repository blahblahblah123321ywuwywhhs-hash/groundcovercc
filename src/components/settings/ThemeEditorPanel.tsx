"use client";

import { useMemo, useRef, useState } from "react";
import { Download, RotateCcw, Upload } from "lucide-react";
import {
  DEFAULT_TERMINAL_THEME,
  INTERFACE_THEME_OPTIONS,
  THEME_EDITOR_TABS,
  THEME_TOKEN_DEFS,
  exportTerminalThemeJson,
  getDefaultTokenValue,
  getThemeTokenValue,
  importTerminalThemeJson,
  setThemeTokenValue,
  themeFromPreset,
  type ChartBackgroundFill,
  type TerminalTheme,
  type ThemeEditorTab,
  type ThemeTokenDef,
} from "@/lib/settings/terminal-theme";
import type { BackgroundThemeId } from "@/lib/settings/background-themes";
import { cn } from "@/lib/utils";

interface ThemeEditorPanelProps {
  theme: TerminalTheme;
  onChange: (theme: TerminalTheme) => void;
}

export function ThemeEditorPanel({ theme, onChange }: ThemeEditorPanelProps) {
  const [tab, setTab] = useState<ThemeEditorTab>("backgrounds");
  const importRef = useRef<HTMLInputElement>(null);

  const tokens = useMemo(
    () => THEME_TOKEN_DEFS.filter((token) => token.tab === tab),
    [tab],
  );

  const applyPreset = (presetId: BackgroundThemeId) => {
    if (presetId === "custom") {
      onChange({ ...theme, interfacePreset: "custom" });
      return;
    }
    onChange(themeFromPreset(presetId));
  };

  const exportTheme = () => {
    const blob = new Blob([exportTerminalThemeJson(theme)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "groundcover-theme.json";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const importTheme = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = importTerminalThemeJson(String(reader.result ?? ""));
      if (parsed) onChange(parsed);
    };
    reader.readAsText(file);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-purple-900/30 bg-[#06070b]">
      <div className="flex items-center justify-between border-b border-purple-900/25 px-4 py-3">
        <h3 className="text-sm font-semibold text-zinc-100">Theme</h3>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-900/60 hover:text-zinc-200"
            title="Import theme"
          >
            <Upload className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={exportTheme}
            className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-900/60 hover:text-zinc-200"
            title="Export theme"
          >
            <Download className="h-4 w-4" />
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) importTheme(file);
              event.target.value = "";
            }}
          />
        </div>
      </div>

      <div className="space-y-4 p-4">
        <label className="block space-y-1.5">
          <span className="text-xs text-zinc-500">Interface theme</span>
          <select
            value={theme.interfacePreset}
            onChange={(event) => applyPreset(event.target.value as BackgroundThemeId)}
            className="w-full rounded-lg border border-purple-900/30 bg-zinc-900/80 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-violet-500/40"
          >
            {INTERFACE_THEME_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.id === "groundcover" ? "Dark (GroundCover)" : option.label}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-wrap gap-1 rounded-lg border border-purple-900/25 bg-zinc-900/40 p-1">
          {THEME_EDITOR_TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition",
                tab === id
                  ? "bg-zinc-800 text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-300",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="space-y-1">
          {tokens.map((token) => (
            <ThemeTokenRow
              key={`${token.tab}-${token.key}`}
              token={token}
              theme={theme}
              onChange={onChange}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => onChange(structuredClone(DEFAULT_TERMINAL_THEME))}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-purple-900/30 px-3 py-2 text-xs text-zinc-400 transition hover:border-violet-500/30 hover:text-violet-200"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset entire theme
        </button>
      </div>
    </div>
  );
}

function ThemeTokenRow({
  token,
  theme,
  onChange,
}: {
  token: ThemeTokenDef;
  theme: TerminalTheme;
  onChange: (theme: TerminalTheme) => void;
}) {
  if (token.kind === "chartFill") {
    const value = theme.backgrounds.chartFill;
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 hover:bg-zinc-900/40">
        <span className="text-sm text-zinc-300">{token.label}</span>
        <div className="flex rounded-md border border-purple-900/30 p-0.5">
          {(["solid", "gradient"] as ChartBackgroundFill[]).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() =>
                onChange(
                  normalizeChartFill(theme, option),
                )
              }
              className={cn(
                "rounded px-2.5 py-1 text-[11px] capitalize transition",
                value === option
                  ? "bg-zinc-800 text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-300",
              )}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const value = getThemeTokenValue(theme, token.path);
  const defaultValue = getDefaultTokenValue(token.path);
  const hideGradientTop = token.key === "chartGradientTop" && theme.backgrounds.chartFill !== "gradient";

  if (hideGradientTop) return null;

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 hover:bg-zinc-900/40">
      <span className="text-sm text-zinc-300">{token.label}</span>
      <div className="flex items-center gap-2">
        <label className="relative flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-md border border-purple-900/30">
          <span className="absolute inset-0" style={{ backgroundColor: value }} />
          <input
            type="color"
            value={value}
            onChange={(event) =>
              onChange(setThemeTokenValue(theme, token.path, event.target.value))
            }
            className="absolute inset-0 cursor-pointer opacity-0"
          />
        </label>
        <input
          value={value}
          onChange={(event) =>
            onChange(setThemeTokenValue(theme, token.path, event.target.value))
          }
          className="w-24 rounded-md border border-purple-900/30 bg-zinc-900/80 px-2 py-1.5 font-mono text-xs uppercase text-zinc-200 outline-none focus:border-violet-500/40"
        />
        <button
          type="button"
          onClick={() => onChange(setThemeTokenValue(theme, token.path, defaultValue))}
          className="rounded-md p-1.5 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-300"
          title="Reset to default"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

function normalizeChartFill(theme: TerminalTheme, chartFill: ChartBackgroundFill): TerminalTheme {
  return {
    ...theme,
    interfacePreset: "custom",
    backgrounds: { ...theme.backgrounds, chartFill },
  };
}

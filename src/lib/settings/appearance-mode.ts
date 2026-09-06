import type { ChartThemePreference, TerminalSettings } from "@/lib/settings/types";
import {
  DEFAULT_TERMINAL_THEME,
  LIGHT_TERMINAL_THEME,
  applyTerminalTheme,
  type TerminalTheme,
} from "@/lib/settings/terminal-theme";

export type ResolvedAppearanceMode = "light" | "dark";

function systemPrefersDark(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function resolveAppearanceMode(
  chartTheme: ChartThemePreference,
): ResolvedAppearanceMode {
  if (chartTheme === "light") return "light";
  if (chartTheme === "system") return systemPrefersDark() ? "dark" : "light";
  return "dark";
}

export function resolveAppearanceTheme(
  settings: Pick<TerminalSettings, "chartTheme" | "terminalTheme">,
): TerminalTheme {
  const mode = resolveAppearanceMode(settings.chartTheme);
  if (mode === "light") return LIGHT_TERMINAL_THEME;
  return settings.terminalTheme ?? DEFAULT_TERMINAL_THEME;
}

export function applyAppearanceSettings(
  settings: Pick<TerminalSettings, "chartTheme" | "terminalTheme">,
): void {
  const mode = resolveAppearanceMode(settings.chartTheme);
  applyTerminalTheme(resolveAppearanceTheme(settings));

  if (typeof document === "undefined") return;

  document.documentElement.dataset.appearance = mode;
  document.documentElement.style.colorScheme = mode;
}

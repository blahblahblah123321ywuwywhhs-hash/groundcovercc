import type { BackgroundThemeId } from "@/lib/settings/background-themes";
import {
  BACKGROUND_THEME_OPTIONS,
  DEFAULT_BACKGROUND_THEME_ID,
  DEFAULT_SURFACE_COLORS,
  surfacesForTheme,
  type SurfaceColors,
} from "@/lib/settings/background-themes";

export type ThemeEditorTab = "backgrounds" | "text" | "actions" | "candle" | "traffic";

export type ChartBackgroundFill = "solid" | "gradient";

export interface TerminalThemeBackgrounds {
  primary: string;
  secondary: string;
  tertiary: string;
  primaryStroke: string;
  secondaryStroke: string;
  subtleBorder: string;
  sidebar: string;
  header: string;
  chart: string;
  table: string;
  chartFill: ChartBackgroundFill;
  chartGradientTop: string;
}

export interface TerminalThemeText {
  primary: string;
  secondary: string;
  muted: string;
  accent: string;
}

export interface TerminalThemeActions {
  accent: string;
  accentHover: string;
  buy: string;
  sell: string;
}

export interface TerminalThemeCandle {
  up: string;
  down: string;
  wickUp: string;
  wickDown: string;
}

export interface TerminalThemeTraffic {
  success: string;
  warning: string;
  error: string;
}

export interface TerminalTheme {
  interfacePreset: BackgroundThemeId;
  backgrounds: TerminalThemeBackgrounds;
  text: TerminalThemeText;
  actions: TerminalThemeActions;
  candle: TerminalThemeCandle;
  traffic: TerminalThemeTraffic;
}

export const THEME_EDITOR_TABS: { id: ThemeEditorTab; label: string }[] = [
  { id: "backgrounds", label: "Backgrounds" },
  { id: "text", label: "Text" },
  { id: "actions", label: "Actions" },
  { id: "candle", label: "Candle" },
  { id: "traffic", label: "Traffic" },
];

export const INTERFACE_THEME_OPTIONS: { id: BackgroundThemeId; label: string }[] = [
  ...BACKGROUND_THEME_OPTIONS.map((option) => ({ id: option.id, label: option.label })),
  { id: "custom", label: "Custom mix" },
];

function normalizeHex(value: string): string | null {
  const raw = value.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(raw)) return null;
  return `#${raw.toLowerCase()}`;
}

function shiftHex(hex: string, dr: number, dg: number, db: number): string {
  const normalized = normalizeHex(hex);
  if (!normalized) return hex;
  const clamp = (value: number) => Math.max(0, Math.min(255, value));
  const r = clamp(Number.parseInt(normalized.slice(1, 3), 16) + dr);
  const g = clamp(Number.parseInt(normalized.slice(3, 5), 16) + dg);
  const b = clamp(Number.parseInt(normalized.slice(5, 7), 16) + db);
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

export const DEFAULT_TERMINAL_THEME: TerminalTheme = {
  interfacePreset: DEFAULT_BACKGROUND_THEME_ID,
  backgrounds: {
    primary: DEFAULT_SURFACE_COLORS.page,
    secondary: DEFAULT_SURFACE_COLORS.panel,
    tertiary: shiftHex(DEFAULT_SURFACE_COLORS.panel, 8, 8, 10),
    primaryStroke: "#27272a",
    secondaryStroke: "#3f3f46",
    subtleBorder: "#18181b",
    sidebar: DEFAULT_SURFACE_COLORS.sidebar,
    header: DEFAULT_SURFACE_COLORS.header,
    chart: DEFAULT_SURFACE_COLORS.chart,
    table: DEFAULT_SURFACE_COLORS.table,
    chartFill: "solid",
    chartGradientTop: shiftHex(DEFAULT_SURFACE_COLORS.chart, 10, 10, 14),
  },
  text: {
    primary: "#f4f4f5",
    secondary: "#a1a1aa",
    muted: "#71717a",
    accent: "#d4d4d8",
  },
  actions: {
    accent: "#a1a1aa",
    accentHover: "#d4d4d8",
    buy: "#34d399",
    sell: "#fb7185",
  },
  candle: {
    up: "#86efac",
    down: "#fb7185",
    wickUp: "#86efac",
    wickDown: "#fb7185",
  },
  traffic: {
    success: "#34d399",
    warning: "#fbbf24",
    error: "#fb7185",
  },
};

export const LIGHT_TERMINAL_THEME: TerminalTheme = {
  interfacePreset: "groundcover",
  backgrounds: {
    primary: "#ebedef",
    secondary: "#ffffff",
    tertiary: "#f2f3f5",
    primaryStroke: "#d4d4d8",
    secondaryStroke: "#e4e4e7",
    subtleBorder: "#dcddde",
    sidebar: "#e3e5e8",
    header: "#f2f3f5",
    chart: "#ffffff",
    table: "#f9fafb",
    chartFill: "solid",
    chartGradientTop: "#f2f3f5",
  },
  text: {
    primary: "#060607",
    secondary: "#4e5058",
    muted: "#949ba4",
    accent: "#2b2d31",
  },
  actions: {
    accent: "#52525b",
    accentHover: "#3f3f46",
    buy: "#059669",
    sell: "#e11d48",
  },
  candle: {
    up: "#16a34a",
    down: "#e11d48",
    wickUp: "#16a34a",
    wickDown: "#e11d48",
  },
  traffic: {
    success: "#059669",
    warning: "#d97706",
    error: "#e11d48",
  },
};

type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export function themeFromPreset(presetId: BackgroundThemeId): TerminalTheme {
  const surfaces = surfacesForTheme(presetId);
  return normalizeTerminalTheme({
    interfacePreset: presetId,
    backgrounds: {
      primary: surfaces.page,
      secondary: surfaces.panel,
      tertiary: shiftHex(surfaces.panel, 8, 8, 10),
      sidebar: surfaces.sidebar,
      header: surfaces.header,
      chart: surfaces.chart,
      table: surfaces.table,
      chartGradientTop: shiftHex(surfaces.chart, 10, 10, 14),
    },
  });
}

export function surfaceColorsFromTheme(theme: TerminalTheme): SurfaceColors {
  return {
    page: theme.backgrounds.primary,
    sidebar: theme.backgrounds.sidebar,
    header: theme.backgrounds.header,
    chart: theme.backgrounds.chart,
    panel: theme.backgrounds.secondary,
    table: theme.backgrounds.table,
  };
}

export function normalizeTerminalTheme(value: DeepPartial<TerminalTheme> | undefined): TerminalTheme {
  const base = DEFAULT_TERMINAL_THEME;
  if (!value) return structuredClone(base);

  const mergeHex = (input: string | undefined, fallback: string) =>
    normalizeHex(input ?? "") ?? fallback;

  return {
    interfacePreset: value.interfacePreset ?? base.interfacePreset,
    backgrounds: {
      primary: mergeHex(value.backgrounds?.primary, base.backgrounds.primary),
      secondary: mergeHex(value.backgrounds?.secondary, base.backgrounds.secondary),
      tertiary: mergeHex(value.backgrounds?.tertiary, base.backgrounds.tertiary),
      primaryStroke: mergeHex(value.backgrounds?.primaryStroke, base.backgrounds.primaryStroke),
      secondaryStroke: mergeHex(value.backgrounds?.secondaryStroke, base.backgrounds.secondaryStroke),
      subtleBorder: mergeHex(value.backgrounds?.subtleBorder, base.backgrounds.subtleBorder),
      sidebar: mergeHex(value.backgrounds?.sidebar, base.backgrounds.sidebar),
      header: mergeHex(value.backgrounds?.header, base.backgrounds.header),
      chart: mergeHex(value.backgrounds?.chart, base.backgrounds.chart),
      table: mergeHex(value.backgrounds?.table, base.backgrounds.table),
      chartFill: value.backgrounds?.chartFill === "gradient" ? "gradient" : "solid",
      chartGradientTop: mergeHex(
        value.backgrounds?.chartGradientTop,
        base.backgrounds.chartGradientTop,
      ),
    },
    text: {
      primary: mergeHex(value.text?.primary, base.text.primary),
      secondary: mergeHex(value.text?.secondary, base.text.secondary),
      muted: mergeHex(value.text?.muted, base.text.muted),
      accent: mergeHex(value.text?.accent, base.text.accent),
    },
    actions: {
      accent: mergeHex(value.actions?.accent, base.actions.accent),
      accentHover: mergeHex(value.actions?.accentHover, base.actions.accentHover),
      buy: mergeHex(value.actions?.buy, base.actions.buy),
      sell: mergeHex(value.actions?.sell, base.actions.sell),
    },
    candle: {
      up: mergeHex(value.candle?.up, base.candle.up),
      down: mergeHex(value.candle?.down, base.candle.down),
      wickUp: mergeHex(value.candle?.wickUp, base.candle.wickUp),
      wickDown: mergeHex(value.candle?.wickDown, base.candle.wickDown),
    },
    traffic: {
      success: mergeHex(value.traffic?.success, base.traffic.success),
      warning: mergeHex(value.traffic?.warning, base.traffic.warning),
      error: mergeHex(value.traffic?.error, base.traffic.error),
    },
  };
}

export function themeFromSurfaceColors(
  surfaces: SurfaceColors,
  interfacePreset: BackgroundThemeId = "custom",
): TerminalTheme {
  return normalizeTerminalTheme({
    interfacePreset,
    backgrounds: {
      primary: surfaces.page,
      secondary: surfaces.panel,
      tertiary: shiftHex(surfaces.panel, 8, 8, 10),
      sidebar: surfaces.sidebar,
      header: surfaces.header,
      chart: surfaces.chart,
      table: surfaces.table,
      chartGradientTop: shiftHex(surfaces.chart, 10, 10, 14),
    },
  });
}

export function applyTerminalTheme(theme: TerminalTheme): TerminalTheme {
  const colors = normalizeTerminalTheme(theme);

  if (typeof document === "undefined") return colors;

  const root = document.documentElement;
  const { backgrounds: bg, text, actions, candle, traffic } = colors;

  root.style.setProperty("--background", bg.primary);
  root.style.setProperty("--panel", bg.secondary);
  root.style.setProperty("--surface-sidebar", bg.sidebar);
  root.style.setProperty("--surface-header", bg.header);
  root.style.setProperty("--surface-chart", bg.chart);
  root.style.setProperty("--surface-table", bg.table);
  root.style.setProperty("--surface-tertiary", bg.tertiary);
  root.style.setProperty("--stroke-primary", bg.primaryStroke);
  root.style.setProperty("--stroke-secondary", bg.secondaryStroke);
  root.style.setProperty("--border-subtle", bg.subtleBorder);
  root.style.setProperty("--surface-chart-gradient-top", bg.chartGradientTop);
  root.dataset.chartFill = bg.chartFill;

  root.style.setProperty("--foreground", text.primary);
  root.style.setProperty("--text-secondary", text.secondary);
  root.style.setProperty("--text-muted", text.muted);
  root.style.setProperty("--text-accent", text.accent);

  root.style.setProperty("--accent", actions.accent);
  root.style.setProperty("--accent-hover", actions.accentHover);
  root.style.setProperty("--action-buy", actions.buy);
  root.style.setProperty("--action-sell", actions.sell);

  root.style.setProperty("--candle-up", candle.up);
  root.style.setProperty("--candle-down", candle.down);
  root.style.setProperty("--candle-wick-up", candle.wickUp);
  root.style.setProperty("--candle-wick-down", candle.wickDown);

  root.style.setProperty("--traffic-success", traffic.success);
  root.style.setProperty("--traffic-warning", traffic.warning);
  root.style.setProperty("--traffic-error", traffic.error);

  return colors;
}

export function exportTerminalThemeJson(theme: TerminalTheme): string {
  return JSON.stringify(normalizeTerminalTheme(theme), null, 2);
}

export function importTerminalThemeJson(raw: string): TerminalTheme | null {
  try {
    const parsed = JSON.parse(raw) as DeepPartial<TerminalTheme>;
    return normalizeTerminalTheme(parsed);
  } catch {
    return null;
  }
}

/** Token definitions per tab for the theme editor UI. */
export type ThemeTokenDef =
  | {
      kind: "color";
      tab: ThemeEditorTab;
      key: string;
      label: string;
      path: string[];
    }
  | {
      kind: "chartFill";
      tab: "backgrounds";
      key: "chartFill";
      label: string;
    };

export const THEME_TOKEN_DEFS: ThemeTokenDef[] = [
  { kind: "color", tab: "backgrounds", key: "primary", label: "Primary background", path: ["backgrounds", "primary"] },
  { kind: "color", tab: "backgrounds", key: "secondary", label: "Secondary background", path: ["backgrounds", "secondary"] },
  { kind: "color", tab: "backgrounds", key: "tertiary", label: "Tertiary background", path: ["backgrounds", "tertiary"] },
  { kind: "color", tab: "backgrounds", key: "primaryStroke", label: "Primary stroke", path: ["backgrounds", "primaryStroke"] },
  { kind: "color", tab: "backgrounds", key: "secondaryStroke", label: "Secondary stroke", path: ["backgrounds", "secondaryStroke"] },
  { kind: "color", tab: "backgrounds", key: "subtleBorder", label: "Subtle border", path: ["backgrounds", "subtleBorder"] },
  { kind: "color", tab: "backgrounds", key: "sidebar", label: "Sidebar", path: ["backgrounds", "sidebar"] },
  { kind: "color", tab: "backgrounds", key: "header", label: "Top header", path: ["backgrounds", "header"] },
  { kind: "color", tab: "backgrounds", key: "chart", label: "Chart background", path: ["backgrounds", "chart"] },
  { kind: "chartFill", tab: "backgrounds", key: "chartFill", label: "Chart background" },
  { kind: "color", tab: "backgrounds", key: "chartGradientTop", label: "Chart gradient top", path: ["backgrounds", "chartGradientTop"] },
  { kind: "color", tab: "backgrounds", key: "table", label: "Data tables", path: ["backgrounds", "table"] },
  { kind: "color", tab: "text", key: "primary", label: "Primary text", path: ["text", "primary"] },
  { kind: "color", tab: "text", key: "secondary", label: "Secondary text", path: ["text", "secondary"] },
  { kind: "color", tab: "text", key: "muted", label: "Muted text", path: ["text", "muted"] },
  { kind: "color", tab: "text", key: "accent", label: "Accent text", path: ["text", "accent"] },
  { kind: "color", tab: "actions", key: "accent", label: "Primary action", path: ["actions", "accent"] },
  { kind: "color", tab: "actions", key: "accentHover", label: "Action hover", path: ["actions", "accentHover"] },
  { kind: "color", tab: "actions", key: "buy", label: "Buy buttons", path: ["actions", "buy"] },
  { kind: "color", tab: "actions", key: "sell", label: "Sell buttons", path: ["actions", "sell"] },
  { kind: "color", tab: "candle", key: "up", label: "Up candle", path: ["candle", "up"] },
  { kind: "color", tab: "candle", key: "down", label: "Down candle", path: ["candle", "down"] },
  { kind: "color", tab: "candle", key: "wickUp", label: "Up wick", path: ["candle", "wickUp"] },
  { kind: "color", tab: "candle", key: "wickDown", label: "Down wick", path: ["candle", "wickDown"] },
  { kind: "color", tab: "traffic", key: "success", label: "Success / profit", path: ["traffic", "success"] },
  { kind: "color", tab: "traffic", key: "warning", label: "Warning", path: ["traffic", "warning"] },
  { kind: "color", tab: "traffic", key: "error", label: "Error / loss", path: ["traffic", "error"] },
];

export function getThemeTokenValue(theme: TerminalTheme, path: string[]): string {
  let current: unknown = theme;
  for (const segment of path) {
    if (typeof current !== "object" || current === null) return "#000000";
    current = (current as Record<string, unknown>)[segment];
  }
  return typeof current === "string" ? current : "#000000";
}

export function setThemeTokenValue(
  theme: TerminalTheme,
  path: string[],
  value: string,
): TerminalTheme {
  const next = structuredClone(theme) as unknown as Record<string, unknown>;
  let cursor: Record<string, unknown> = next;
  for (let index = 0; index < path.length - 1; index += 1) {
    const segment = path[index]!;
    const child = cursor[segment];
    if (typeof child !== "object" || child === null) {
      cursor[segment] = {};
    }
    cursor = cursor[segment] as Record<string, unknown>;
  }
  cursor[path[path.length - 1]!] = normalizeHex(value) ?? value;
  next.interfacePreset = "custom";
  return normalizeTerminalTheme(next as DeepPartial<TerminalTheme>);
}

export function getDefaultTokenValue(path: string[]): string {
  return getThemeTokenValue(DEFAULT_TERMINAL_THEME, path);
}

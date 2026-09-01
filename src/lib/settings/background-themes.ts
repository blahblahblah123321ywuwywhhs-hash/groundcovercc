export type BackgroundThemeId =
  | "groundcover"
  | "obsidian"
  | "navy"
  | "forest"
  | "wine"
  | "slate"
  | "custom";

export type SurfaceColorKey = "page" | "sidebar" | "header" | "chart" | "panel" | "table";

export interface SurfaceColors {
  page: string;
  sidebar: string;
  header: string;
  chart: string;
  panel: string;
  table: string;
}

export interface BackgroundThemeOption {
  id: BackgroundThemeId;
  label: string;
  surfaces: SurfaceColors;
}

export const SURFACE_COLOR_FIELDS: {
  key: SurfaceColorKey;
  label: string;
  hint: string;
}[] = [
  { key: "page", label: "Page background", hint: "Gaps between panels and main area" },
  { key: "sidebar", label: "Sidebar", hint: "Left navigation rail" },
  { key: "header", label: "Top header", hint: "Search bar and account row" },
  { key: "chart", label: "Chart", hint: "Candlestick plot background" },
  { key: "panel", label: "Cards & widgets", hint: "Trade panel, token strip, cards" },
  { key: "table", label: "Data tables", hint: "Positions board and tables" },
];

export const DEFAULT_SURFACE_COLORS: SurfaceColors = {
  page: "#030305",
  sidebar: "#06060a",
  header: "#08080d",
  chart: "#07070c",
  panel: "#0a0a0f",
  table: "#07070c",
};

export const BACKGROUND_THEME_OPTIONS: BackgroundThemeOption[] = [
  { id: "groundcover", label: "GroundCover", surfaces: DEFAULT_SURFACE_COLORS },
  {
    id: "obsidian",
    label: "Obsidian",
    surfaces: {
      page: "#0a0a0a",
      sidebar: "#070707",
      header: "#0c0c0c",
      chart: "#0b0b0b",
      panel: "#121212",
      table: "#0b0b0b",
    },
  },
  {
    id: "navy",
    label: "Midnight navy",
    surfaces: {
      page: "#050814",
      sidebar: "#030510",
      header: "#060a18",
      chart: "#050913",
      panel: "#0c1224",
      table: "#050913",
    },
  },
  {
    id: "forest",
    label: "Forest",
    surfaces: {
      page: "#040806",
      sidebar: "#020503",
      header: "#060a07",
      chart: "#050907",
      panel: "#0a120c",
      table: "#050907",
    },
  },
  {
    id: "wine",
    label: "Wine",
    surfaces: {
      page: "#0a0408",
      sidebar: "#070205",
      header: "#0c060a",
      chart: "#0a0509",
      panel: "#140810",
      table: "#0a0509",
    },
  },
  {
    id: "slate",
    label: "Slate",
    surfaces: {
      page: "#0b0d10",
      sidebar: "#08090c",
      header: "#0d1016",
      chart: "#0a0c10",
      panel: "#141820",
      table: "#0a0c10",
    },
  },
];

export const DEFAULT_BACKGROUND_THEME_ID: BackgroundThemeId = "groundcover";
export const DEFAULT_CUSTOM_BACKGROUND_COLOR = "030305";

function normalizeHex(value: string): string | null {
  const raw = value.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(raw)) return null;
  return `#${raw.toLowerCase()}`;
}

export function normalizeSurfaceColors(value: Partial<SurfaceColors> | undefined): SurfaceColors {
  if (!value) return { ...DEFAULT_SURFACE_COLORS };
  return {
    page: normalizeHex(value.page ?? "") ?? DEFAULT_SURFACE_COLORS.page,
    sidebar: normalizeHex(value.sidebar ?? "") ?? DEFAULT_SURFACE_COLORS.sidebar,
    header: normalizeHex(value.header ?? "") ?? DEFAULT_SURFACE_COLORS.header,
    chart: normalizeHex(value.chart ?? "") ?? DEFAULT_SURFACE_COLORS.chart,
    panel: normalizeHex(value.panel ?? "") ?? DEFAULT_SURFACE_COLORS.panel,
    table: normalizeHex(value.table ?? "") ?? DEFAULT_SURFACE_COLORS.table,
  };
}

export function derivePanelColor(background: string): string {
  const hex = normalizeHex(background);
  if (!hex) return DEFAULT_SURFACE_COLORS.panel;

  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);

  const mix = (channel: number) =>
    Math.min(255, Math.round(channel + (255 - channel) * 0.08 + 6));

  const toHex = (channel: number) => channel.toString(16).padStart(2, "0");

  return `#${toHex(mix(r))}${toHex(mix(g))}${toHex(mix(b))}`;
}

function shiftChannel(channel: number, delta: number): number {
  return Math.max(0, Math.min(255, channel + delta));
}

function shiftHex(hex: string, dr: number, dg: number, db: number): string {
  const normalized = normalizeHex(hex);
  if (!normalized) return DEFAULT_SURFACE_COLORS.page;

  const r = shiftChannel(Number.parseInt(normalized.slice(1, 3), 16), dr);
  const g = shiftChannel(Number.parseInt(normalized.slice(3, 5), 16), dg);
  const b = shiftChannel(Number.parseInt(normalized.slice(5, 7), 16), db);
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

/** Build a full surface palette from a single page color pick. */
export function surfacesFromPageColor(pageHex: string): SurfaceColors {
  const page = normalizeHex(pageHex) ?? DEFAULT_SURFACE_COLORS.page;
  const panel = derivePanelColor(page);
  return {
    page,
    sidebar: shiftHex(page, -3, -3, -3),
    header: shiftHex(page, 5, 5, 8),
    chart: shiftHex(page, 4, 4, 7),
    panel,
    table: shiftHex(page, 4, 4, 7),
  };
}

export function surfacesForTheme(
  themeId: BackgroundThemeId,
  customBackgroundColor?: string,
): SurfaceColors {
  if (themeId === "custom") {
    return surfacesFromPageColor(customBackgroundColor ?? DEFAULT_CUSTOM_BACKGROUND_COLOR);
  }

  const preset = BACKGROUND_THEME_OPTIONS.find((option) => option.id === themeId);
  return preset?.surfaces ?? DEFAULT_SURFACE_COLORS;
}

/** @deprecated Use surfacesForTheme */
export function resolveBackgroundTheme(
  themeId: BackgroundThemeId,
  customBackgroundColor?: string,
): { background: string; panel: string } {
  const surfaces = surfacesForTheme(themeId, customBackgroundColor);
  return { background: surfaces.page, panel: surfaces.panel };
}

export function applySurfaceTheme(surfaces: SurfaceColors): SurfaceColors {
  const colors = normalizeSurfaceColors(surfaces);

  if (typeof document !== "undefined") {
    document.documentElement.style.setProperty("--background", colors.page);
    document.documentElement.style.setProperty("--panel", colors.panel);
    document.documentElement.style.setProperty("--surface-sidebar", colors.sidebar);
    document.documentElement.style.setProperty("--surface-header", colors.header);
    document.documentElement.style.setProperty("--surface-chart", colors.chart);
    document.documentElement.style.setProperty("--surface-table", colors.table);
  }

  return colors;
}

export function applyBackgroundTheme(
  themeId: BackgroundThemeId,
  customBackgroundColor?: string,
  surfaceOverrides?: Partial<SurfaceColors>,
): SurfaceColors {
  const base = surfacesForTheme(themeId, customBackgroundColor);
  return applySurfaceTheme({ ...base, ...surfaceOverrides });
}

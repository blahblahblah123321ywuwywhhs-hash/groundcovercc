export type BackgroundThemeId =
  | "groundcover"
  | "obsidian"
  | "navy"
  | "forest"
  | "wine"
  | "slate"
  | "custom";

export interface BackgroundThemeColors {
  background: string;
  panel: string;
}

export interface BackgroundThemeOption {
  id: BackgroundThemeId;
  label: string;
  colors: BackgroundThemeColors;
}

export const BACKGROUND_THEME_OPTIONS: BackgroundThemeOption[] = [
  {
    id: "groundcover",
    label: "GroundCover",
    colors: { background: "#030305", panel: "#0a0a0f" },
  },
  {
    id: "obsidian",
    label: "Obsidian",
    colors: { background: "#0a0a0a", panel: "#121212" },
  },
  {
    id: "navy",
    label: "Midnight navy",
    colors: { background: "#050814", panel: "#0c1224" },
  },
  {
    id: "forest",
    label: "Forest",
    colors: { background: "#040806", panel: "#0a120c" },
  },
  {
    id: "wine",
    label: "Wine",
    colors: { background: "#0a0408", panel: "#140810" },
  },
  {
    id: "slate",
    label: "Slate",
    colors: { background: "#0b0d10", panel: "#141820" },
  },
];

export const DEFAULT_BACKGROUND_THEME_ID: BackgroundThemeId = "groundcover";
export const DEFAULT_CUSTOM_BACKGROUND_COLOR = "030305";

function normalizeHex(value: string): string | null {
  const raw = value.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(raw)) return null;
  return `#${raw.toLowerCase()}`;
}

export function derivePanelColor(background: string): string {
  const hex = normalizeHex(background);
  if (!hex) return "#0a0a0f";

  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);

  const mix = (channel: number) =>
    Math.min(255, Math.round(channel + (255 - channel) * 0.08 + 6));

  const toHex = (channel: number) => channel.toString(16).padStart(2, "0");

  return `#${toHex(mix(r))}${toHex(mix(g))}${toHex(mix(b))}`;
}

export function resolveBackgroundTheme(
  themeId: BackgroundThemeId,
  customBackgroundColor?: string,
): BackgroundThemeColors {
  if (themeId === "custom") {
    const background =
      normalizeHex(customBackgroundColor ?? DEFAULT_CUSTOM_BACKGROUND_COLOR) ??
      BACKGROUND_THEME_OPTIONS[0].colors.background;
    return { background, panel: derivePanelColor(background) };
  }

  const preset = BACKGROUND_THEME_OPTIONS.find((option) => option.id === themeId);
  return preset?.colors ?? BACKGROUND_THEME_OPTIONS[0].colors;
}

export function applyBackgroundTheme(
  themeId: BackgroundThemeId,
  customBackgroundColor?: string,
): BackgroundThemeColors {
  const colors = resolveBackgroundTheme(themeId, customBackgroundColor);

  if (typeof document !== "undefined") {
    document.documentElement.style.setProperty("--background", colors.background);
    document.documentElement.style.setProperty("--panel", colors.panel);
  }

  return colors;
}

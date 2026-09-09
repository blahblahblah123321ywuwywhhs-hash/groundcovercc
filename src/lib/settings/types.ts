export type DisplayMode = "simplified" | "advanced";

import type { BackgroundThemeId, SurfaceColors } from "@/lib/settings/background-themes";
import {
  DEFAULT_BACKGROUND_THEME_ID,
  DEFAULT_CUSTOM_BACKGROUND_COLOR,
  normalizeSurfaceColors,
  surfacesForTheme,
} from "@/lib/settings/background-themes";
import {
  DEFAULT_TERMINAL_THEME,
  normalizeTerminalTheme,
  themeFromSurfaceColors,
  type TerminalTheme,
} from "@/lib/settings/terminal-theme";

export type { BackgroundThemeId, SurfaceColors, TerminalTheme };

export type SimplifiedMetricKey =
  | "price"
  | "marketCap"
  | "liquidity"
  | "volume"
  | "holders"
  | "topHolderConcentration"
  | "developerAllocation"
  | "vestingStatus"
  | "tokenAge";

export type AdvancedMetricKey =
  | "totalSupply"
  | "supplyStatus"
  | "circulatingSupply"
  | "developerWallet"
  | "teamTreasuryWallets"
  | "holderDistributionChart"
  | "top20Holders"
  | "vestingSchedule"
  | "liquidityPoolAddresses"
  | "liquidityLockStatus"
  | "ownershipRenounced"
  | "freezeAuthority"
  | "blacklistWhitelist"
  | "taxes"
  | "maxTransactionLimits"
  | "priceImpactEstimate"
  | "walletMovementHistory"
  | "contractAuditLinks";

export type MetricKey = SimplifiedMetricKey | AdvancedMetricKey;

export const SIMPLIFIED_METRIC_OPTIONS: {
  key: SimplifiedMetricKey;
  label: string;
}[] = [
  { key: "price", label: "Price" },
  { key: "marketCap", label: "Market cap" },
  { key: "liquidity", label: "Liquidity" },
  { key: "volume", label: "Volume" },
  { key: "holders", label: "Holders" },
  { key: "topHolderConcentration", label: "Top holder concentration" },
  { key: "developerAllocation", label: "Artist allocation" },
  { key: "vestingStatus", label: "Artist token lock status" },
  { key: "tokenAge", label: "Token age" },
];

export const ADVANCED_METRIC_OPTIONS: {
  key: AdvancedMetricKey;
  label: string;
}[] = [
  { key: "totalSupply", label: "Total supply" },
  { key: "supplyStatus", label: "Supply fixed / mintable status" },
  { key: "circulatingSupply", label: "Circulating supply" },
  { key: "developerWallet", label: "Artist wallet address" },
  { key: "teamTreasuryWallets", label: "Artist lock escrow" },
  { key: "holderDistributionChart", label: "Full holder distribution chart" },
  { key: "top20Holders", label: "Top 20 holder list" },
  { key: "vestingSchedule", label: "Detailed vesting schedule" },
  { key: "liquidityPoolAddresses", label: "Liquidity pool addresses" },
  { key: "liquidityLockStatus", label: "Liquidity lock / burn status" },
  { key: "ownershipRenounced", label: "Ownership renounced / authority status" },
  { key: "freezeAuthority", label: "Freeze authority present?" },
  { key: "blacklistWhitelist", label: "Blacklist / whitelist capability" },
  { key: "taxes", label: "Transfer / buy / sell taxes" },
  { key: "maxTransactionLimits", label: "Max transaction limits" },
  { key: "priceImpactEstimate", label: "Estimated price impact calculator" },
  { key: "walletMovementHistory", label: "Large wallet movement history" },
  { key: "contractAuditLinks", label: "Contract source / audit links" },
];

export type EnabledMetrics = Record<MetricKey, boolean>;

export type AppLanguage = "en" | "es" | "fr" | "pt";
export type AppCurrency = "usd" | "eur" | "gbp" | "sol";
export type ChartThemePreference = "dark" | "light" | "system";

export type BuyOrderPresets = [string, string, string, string];

export const DEFAULT_BUY_ORDER_PRESETS: BuyOrderPresets = ["0.1", "0.25", "0.5", "1"];

export interface TerminalSettings {
  settingsVersion: number;
  enabledMetrics: EnabledMetrics;
  navVisibility: Record<string, boolean>;
  language: AppLanguage;
  currency: AppCurrency;
  chartTheme: ChartThemePreference;
  backgroundTheme: BackgroundThemeId;
  customBackgroundColor: string;
  terminalTheme: TerminalTheme;
  compactLayout: boolean;
  buyOrderPresets: BuyOrderPresets;
  premiereAlerts: boolean;
  announcementAlerts: boolean;
  followerAlerts: boolean;
  snippetBidAlerts: boolean;
  priceAlertSounds: boolean;
  autoRefreshFeed: boolean;
  notificationsEnabled: boolean;
}

export function createDefaultNavVisibility(): Record<string, boolean> {
  const visibility: Record<string, boolean> = {};
  for (const { href } of [
    { href: "/market" },
    { href: "/hoarding" },
    { href: "/feed" },
    { href: "/announcements" },
    { href: "/leaderboard" },
    { href: "/premiere" },
    { href: "/beat-drops" },
    { href: "/demo" },
    { href: "/vault" },
    { href: "/watchlist" },
    { href: "/following" },
    { href: "/launch" },
  ]) {
    visibility[href] = true;
  }
  visibility["/demo"] = false;
  return visibility;
}

export function createDefaultEnabledMetrics(): EnabledMetrics {
  const enabled = {} as EnabledMetrics;

  for (const { key } of SIMPLIFIED_METRIC_OPTIONS) {
    enabled[key] = true;
  }

  for (const { key } of ADVANCED_METRIC_OPTIONS) {
    enabled[key] = false;
  }

  return enabled;
}

export const DEFAULT_SETTINGS: TerminalSettings = {
  settingsVersion: 8,
  enabledMetrics: createDefaultEnabledMetrics(),
  navVisibility: createDefaultNavVisibility(),
  language: "en",
  currency: "usd",
  chartTheme: "dark",
  backgroundTheme: DEFAULT_BACKGROUND_THEME_ID,
  customBackgroundColor: DEFAULT_CUSTOM_BACKGROUND_COLOR,
  terminalTheme: structuredClone(DEFAULT_TERMINAL_THEME),
  compactLayout: false,
  buyOrderPresets: [...DEFAULT_BUY_ORDER_PRESETS],
  premiereAlerts: true,
  announcementAlerts: true,
  followerAlerts: true,
  snippetBidAlerts: true,
  priceAlertSounds: false,
  autoRefreshFeed: true,
  notificationsEnabled: true,
};

export const LANGUAGE_OPTIONS: { id: AppLanguage; label: string }[] = [
  { id: "en", label: "English" },
  { id: "es", label: "Español" },
  { id: "fr", label: "Français" },
  { id: "pt", label: "Português" },
];

export const CURRENCY_OPTIONS: { id: AppCurrency; label: string }[] = [
  { id: "usd", label: "USD ($)" },
  { id: "eur", label: "EUR (€)" },
  { id: "gbp", label: "GBP (£)" },
  { id: "sol", label: "SOL" },
];

export const SETTINGS_STORAGE_KEY = "groundcover-settings";

function migrateLegacySettings(
  parsed: Partial<
    TerminalSettings & { displayMode?: DisplayMode; surfaceColors?: SurfaceColors }
  >,
): TerminalSettings {
  if (parsed.enabledMetrics) {
    const version = parsed.settingsVersion ?? 1;
    const navVisibility = {
      ...createDefaultNavVisibility(),
      ...parsed.navVisibility,
    };

    if (version < 2) {
      if (parsed.navVisibility?.["/demo"] === undefined) navVisibility["/demo"] = false;
      if (parsed.navVisibility?.["/history"] === undefined) navVisibility["/history"] = false;
      if (parsed.navVisibility?.["/dictionary"] === undefined) navVisibility["/dictionary"] = false;
    }

    if (version < 3) {
      navVisibility["/dictionary"] = true;
    }

    const settingsVersion = 8;

    const backgroundTheme =
      version < 8 ? DEFAULT_BACKGROUND_THEME_ID : (parsed.backgroundTheme ?? DEFAULT_BACKGROUND_THEME_ID);
    const customBackgroundColor = parsed.customBackgroundColor ?? DEFAULT_CUSTOM_BACKGROUND_COLOR;

    let terminalTheme = DEFAULT_TERMINAL_THEME;
    if (version < 8) {
      terminalTheme = structuredClone(DEFAULT_TERMINAL_THEME);
    } else if (parsed.terminalTheme) {
      terminalTheme = normalizeTerminalTheme(parsed.terminalTheme);
    } else if (parsed.settingsVersion && parsed.settingsVersion >= 6 && parsed.surfaceColors) {
      terminalTheme = themeFromSurfaceColors(
        normalizeSurfaceColors(parsed.surfaceColors),
        backgroundTheme,
      );
    } else {
      terminalTheme = themeFromSurfaceColors(
        surfacesForTheme(backgroundTheme, customBackgroundColor),
        backgroundTheme,
      );
    }

    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      settingsVersion,
      enabledMetrics: {
        ...createDefaultEnabledMetrics(),
        ...parsed.enabledMetrics,
      },
      navVisibility,
      backgroundTheme: terminalTheme.interfacePreset,
      customBackgroundColor,
      terminalTheme,
      buyOrderPresets: normalizeBuyOrderPresets(parsed.buyOrderPresets),
    };
  }

  const enabledMetrics = createDefaultEnabledMetrics();

  if (parsed.displayMode === "advanced") {
    for (const { key } of SIMPLIFIED_METRIC_OPTIONS) {
      enabledMetrics[key] = false;
    }
    for (const { key } of ADVANCED_METRIC_OPTIONS) {
      enabledMetrics[key] = true;
    }
  }

  return { ...DEFAULT_SETTINGS, enabledMetrics };
}

export function loadSettings(): TerminalSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;

  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<
      TerminalSettings & { displayMode?: DisplayMode }
    >;
    return migrateLegacySettings(parsed);
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: TerminalSettings): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

export function countEnabledMetrics(enabledMetrics: EnabledMetrics): number {
  return Object.values(enabledMetrics).filter(Boolean).length;
}

export function normalizeBuyOrderPresets(value: unknown): BuyOrderPresets {
  if (!Array.isArray(value) || value.length !== 4) {
    return [...DEFAULT_BUY_ORDER_PRESETS];
  }

  return value.map((entry, index) => {
    const parsed = Number.parseFloat(String(entry).trim());
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return DEFAULT_BUY_ORDER_PRESETS[index] ?? "0.25";
    }
    return String(parsed);
  }) as BuyOrderPresets;
}

// Backwards-compatible exports used elsewhere
export const SIMPLIFIED_METRICS = SIMPLIFIED_METRIC_OPTIONS.map(
  (option) => option.label,
);

export const ADVANCED_METRICS = ADVANCED_METRIC_OPTIONS.map(
  (option) => option.label,
);

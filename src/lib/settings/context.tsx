"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_SETTINGS,
  createDefaultNavVisibility,
  loadSettings,
  saveSettings,
  type MetricKey,
  type TerminalSettings,
} from "@/lib/settings/types";
import { applyAppearanceSettings } from "@/lib/settings/appearance-mode";

interface SettingsContextValue {
  settings: TerminalSettings;
  enabledMetrics: TerminalSettings["enabledMetrics"];
  isMetricEnabled: (key: MetricKey) => boolean;
  toggleMetric: (key: MetricKey, enabled: boolean) => void;
  isNavItemVisible: (href: string) => boolean;
  toggleNavItem: (href: string, visible: boolean) => void;
  resetNavItems: () => void;
  updateSettings: (patch: Partial<TerminalSettings>) => void;
  enabledCount: number;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<TerminalSettings>(() =>
    typeof window !== "undefined" ? loadSettings() : DEFAULT_SETTINGS,
  );

  useEffect(() => {
    applyAppearanceSettings(settings);
  }, [settings.chartTheme, settings.terminalTheme]);

  useEffect(() => {
    if (settings.chartTheme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyAppearanceSettings(settings);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [settings.chartTheme, settings.terminalTheme]);

  const persist = useCallback((next: TerminalSettings) => {
    saveSettings(next);
    return next;
  }, []);

  const toggleMetric = useCallback((key: MetricKey, enabled: boolean) => {
    setSettings((prev) =>
      persist({
        ...prev,
        enabledMetrics: {
          ...prev.enabledMetrics,
          [key]: enabled,
        },
      }),
    );
  }, [persist]);

  const updateSettings = useCallback((patch: Partial<TerminalSettings>) => {
    setSettings((prev) => persist({ ...prev, ...patch }));
  }, [persist]);

  const toggleNavItem = useCallback((href: string, visible: boolean) => {
    setSettings((prev) =>
      persist({
        ...prev,
        settingsVersion: Math.max(prev.settingsVersion ?? 1, 8),
        navVisibility: {
          ...prev.navVisibility,
          [href]: visible,
        },
      }),
    );
  }, [persist]);

  const resetNavItems = useCallback(() => {
    setSettings((prev) =>
      persist({
        ...prev,
        navVisibility: createDefaultNavVisibility(),
      }),
    );
  }, [persist]);

  const value = useMemo(() => {
    const enabledCount = Object.values(settings.enabledMetrics).filter(Boolean).length;

    return {
      settings,
      enabledMetrics: settings.enabledMetrics,
      isMetricEnabled: (key: MetricKey) => settings.enabledMetrics[key] ?? false,
      toggleMetric,
      isNavItemVisible: (href: string) => settings.navVisibility[href] !== false,
      toggleNavItem,
      resetNavItems,
      updateSettings,
      enabledCount,
    };
  }, [settings, toggleMetric, toggleNavItem, resetNavItems, updateSettings]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error("useSettings must be used within SettingsProvider");
  }
  return context;
}

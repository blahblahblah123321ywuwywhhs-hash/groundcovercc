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
  loadSettings,
  saveSettings,
  type MetricKey,
  type TerminalSettings,
} from "@/lib/settings/types";

interface SettingsContextValue {
  settings: TerminalSettings;
  enabledMetrics: TerminalSettings["enabledMetrics"];
  isMetricEnabled: (key: MetricKey) => boolean;
  toggleMetric: (key: MetricKey, enabled: boolean) => void;
  enabledCount: number;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<TerminalSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    setSettings(loadSettings());
  }, []);

  const toggleMetric = useCallback((key: MetricKey, enabled: boolean) => {
    setSettings((prev) => {
      const next = {
        ...prev,
        enabledMetrics: {
          ...prev.enabledMetrics,
          [key]: enabled,
        },
      };
      saveSettings(next);
      return next;
    });
  }, []);

  const value = useMemo(() => {
    const enabledCount = Object.values(settings.enabledMetrics).filter(Boolean)
      .length;

    return {
      settings,
      enabledMetrics: settings.enabledMetrics,
      isMetricEnabled: (key: MetricKey) => settings.enabledMetrics[key] ?? false,
      toggleMetric,
      enabledCount,
    };
  }, [settings, toggleMetric]);

  return (
    <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error("useSettings must be used within SettingsProvider");
  }
  return context;
}

"use client";

import { useCallback, useEffect, useState } from "react";
import {
  isChartMarketUnlocked,
  loadMarketMode,
  saveMarketMode,
  type MarketMode,
} from "@/lib/experience/market-modes";

export function useMarketMode(
  initialLane?: string | null,
  options?: { preferChart?: boolean; chartUnlockedByDefault?: boolean },
) {
  const preferChart = options?.preferChart ?? false;
  const [mode, setModeState] = useState<MarketMode>(preferChart ? "chart" : "hoard");
  const [chartUnlocked, setChartUnlocked] = useState(options?.chartUnlockedByDefault ?? false);

  useEffect(() => {
    if (initialLane === "stack" || initialLane === "hoard") {
      saveMarketMode("hoard");
      setModeState("hoard");
    } else if (initialLane === "chart") {
      saveMarketMode("chart");
      setModeState("chart");
    } else {
      setModeState(loadMarketMode({ preferChart }));
    }
    setChartUnlocked(
      (options?.chartUnlockedByDefault ?? false) || isChartMarketUnlocked(),
    );
  }, [initialLane, preferChart, options?.chartUnlockedByDefault]);

  const setMode = useCallback((next: MarketMode) => {
    saveMarketMode(next);
    setModeState(next);
  }, []);

  const refreshUnlock = useCallback(() => {
    setChartUnlocked(isChartMarketUnlocked());
  }, []);

  return { mode, setMode, chartUnlocked, refreshUnlock };
}

"use client";

import { useCallback, useEffect, useState } from "react";
import {
  isChartMarketUnlocked,
  loadMarketMode,
  saveMarketMode,
  type MarketMode,
} from "@/lib/experience/market-modes";

export function useMarketMode(initialLane?: string | null) {
  const [mode, setModeState] = useState<MarketMode>("hoard");
  const [chartUnlocked, setChartUnlocked] = useState(false);

  useEffect(() => {
    if (initialLane === "stack" || initialLane === "hoard") {
      saveMarketMode("hoard");
      setModeState("hoard");
    } else if (initialLane === "chart") {
      saveMarketMode("chart");
      setModeState("chart");
    } else {
      setModeState(loadMarketMode());
    }
    setChartUnlocked(isChartMarketUnlocked());
  }, [initialLane]);

  const setMode = useCallback((next: MarketMode) => {
    saveMarketMode(next);
    setModeState(next);
  }, []);

  const refreshUnlock = useCallback(() => {
    setChartUnlocked(isChartMarketUnlocked());
  }, []);

  return { mode, setMode, chartUnlocked, refreshUnlock };
}

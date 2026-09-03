"use client";

import { useCallback, useEffect, useState } from "react";
import {
  isChartMarketUnlocked,
  loadMarketMode,
  saveMarketMode,
  type MarketMode,
} from "@/lib/experience/market-modes";

export function useMarketMode() {
  const [mode, setModeState] = useState<MarketMode>("hoard");
  const [chartUnlocked, setChartUnlocked] = useState(false);

  useEffect(() => {
    setModeState(loadMarketMode());
    setChartUnlocked(isChartMarketUnlocked());
  }, []);

  const setMode = useCallback((next: MarketMode) => {
    saveMarketMode(next);
    setModeState(next);
  }, []);

  const refreshUnlock = useCallback(() => {
    setChartUnlocked(isChartMarketUnlocked());
  }, []);

  return { mode, setMode, chartUnlocked, refreshUnlock };
}

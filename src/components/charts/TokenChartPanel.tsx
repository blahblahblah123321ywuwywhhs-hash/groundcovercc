"use client";

import { useCallback, useEffect, useState } from "react";
import { TradingChart } from "@/components/charts/TradingChart";
import type { ChartTimeframe } from "@/lib/demo/types";
import type { OhlcvCandle } from "@/lib/types";

interface TokenChartPanelProps {
  poolAddress: string;
  initialData: OhlcvCandle[];
}

export function TokenChartPanel({ poolAddress, initialData }: TokenChartPanelProps) {
  const [timeframe, setTimeframe] = useState<ChartTimeframe>("5m");
  const [data, setData] = useState<OhlcvCandle[]>(initialData);
  const [loading, setLoading] = useState(false);

  const loadChart = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `/api/chart/${encodeURIComponent(poolAddress)}?timeframe=${timeframe}`,
      );
      const json = (await response.json()) as { candles?: OhlcvCandle[] };
      if (response.ok) {
        setData(json.candles ?? []);
      }
    } catch {
      // Keep previous data on failure.
    } finally {
      setLoading(false);
    }
  }, [poolAddress, timeframe]);

  useEffect(() => {
    loadChart();
  }, [loadChart]);

  return (
    <TradingChart
      data={data}
      timeframe={timeframe}
      onTimeframeChange={setTimeframe}
      loading={loading}
    />
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { TradingChart } from "@/components/charts/TradingChart";
import type { ChartTimeframe } from "@/lib/demo/types";
import type { OhlcvCandle } from "@/lib/types";

interface TokenChartPanelProps {
  poolAddress: string;
  initialData: OhlcvCandle[];
  frozen?: boolean;
  frozenLabel?: string;
}

export function TokenChartPanel({
  poolAddress,
  initialData,
  frozen = false,
  frozenLabel,
}: TokenChartPanelProps) {
  const [timeframe, setTimeframe] = useState<ChartTimeframe>("5m");
  const [data, setData] = useState<OhlcvCandle[]>(initialData);
  const [loading, setLoading] = useState(false);

  const loadChart = useCallback(async () => {
    if (frozen) return;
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
  }, [poolAddress, timeframe, frozen]);

  useEffect(() => {
    if (!frozen) loadChart();
  }, [loadChart, frozen]);

  return (
    <div className="relative">
      {frozen && (
        <div className="mb-3 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
          {frozenLabel ?? "Chart sealed — Genesis antique reference price."}
        </div>
      )}
      <TradingChart
        data={data}
        timeframe={timeframe}
        onTimeframeChange={frozen ? undefined : setTimeframe}
        loading={loading && !frozen}
      />
    </div>
  );
}

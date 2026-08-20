"use client";

import { useCallback, useEffect, useState } from "react";
import { TradingChart } from "@/components/charts/TradingChart";
import { ChartHolderTools } from "@/components/holders/ChartHolderTools";
import type { ChartTimeframe } from "@/lib/demo/types";
import type { OhlcvCandle } from "@/lib/types";

interface TokenChartPanelProps {
  poolAddress: string;
  initialData: OhlcvCandle[];
  frozen?: boolean;
  frozenLabel?: string;
  /** Enables holder stats toolbar above chart (trade terminal) */
  mint?: string;
  symbol?: string;
  terminal?: boolean;
}

export function TokenChartPanel({
  poolAddress,
  initialData,
  frozen = false,
  frozenLabel,
  mint,
  symbol,
  terminal = false,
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
    <div className={terminal ? "flex flex-1 flex-col" : "relative"}>
      {frozen && (
        <div className="mb-3 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
          {frozenLabel ?? "Chart sealed — Genesis antique reference price."}
        </div>
      )}
      {mint && symbol && (
        <ChartHolderTools mint={mint} symbol={symbol} />
      )}
      <div className={terminal ? "flex-1 p-3" : undefined}>
        <TradingChart
          data={data}
          timeframe={timeframe}
          onTimeframeChange={frozen ? undefined : setTimeframe}
          loading={loading && !frozen}
          height={terminal ? 380 : 460}
          embedded={terminal}
        />
      </div>
    </div>
  );
}

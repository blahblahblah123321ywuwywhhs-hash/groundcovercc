"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CandlestickSeries,
  ColorType,
  LineSeries,
  createChart,
  type IChartApi,
  type ISeriesApi,
} from "lightweight-charts";
import type { OhlcvCandle } from "@/lib/types";
import type { ChartStyle, ChartTheme, ChartTimeframe } from "@/lib/demo/types";
import { CHART_THEMES, DEFAULT_CHART_THEME } from "@/lib/demo/types";
import { cn } from "@/lib/utils";

interface TradingChartProps {
  data: OhlcvCandle[];
  timeframe: ChartTimeframe;
  onTimeframeChange?: (timeframe: ChartTimeframe) => void;
  loading?: boolean;
}

const TIMEFRAMES: ChartTimeframe[] = ["5m", "15m", "1h", "4h"];

export function TradingChart({
  data,
  timeframe,
  onTimeframeChange,
  loading = false,
}: TradingChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const lineRef = useRef<ISeriesApi<"Line"> | null>(null);
  const [chartStyle, setChartStyle] = useState<ChartStyle>("candlestick");
  const [themeKey, setThemeKey] = useState<keyof typeof CHART_THEMES>("violet");
  const theme: ChartTheme = CHART_THEMES[themeKey] ?? DEFAULT_CHART_THEME;

  const initChart = useCallback(() => {
    if (!containerRef.current) return;

    chartRef.current?.remove();

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "#a1a1aa",
      },
      grid: {
        vertLines: { color: "rgba(39, 39, 42, 0.5)" },
        horzLines: { color: "rgba(39, 39, 42, 0.5)" },
      },
      rightPriceScale: { borderColor: "rgba(39, 39, 42, 0.8)" },
      timeScale: { borderColor: "rgba(39, 39, 42, 0.8)" },
      crosshair: {
        vertLine: { color: "rgba(139, 92, 246, 0.4)" },
        horzLine: { color: "rgba(139, 92, 246, 0.4)" },
      },
      width: containerRef.current.clientWidth,
      height: 420,
    });

    chartRef.current = chart;
  }, []);

  useEffect(() => {
    initChart();

    const onResize = () => {
      if (containerRef.current && chartRef.current) {
        chartRef.current.applyOptions({ width: containerRef.current.clientWidth });
      }
    };

    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      chartRef.current?.remove();
      chartRef.current = null;
      candleRef.current = null;
      lineRef.current = null;
    };
  }, [initChart]);

  useEffect(() => {
    if (!chartRef.current) return;

    const chart = chartRef.current;
    if (candleRef.current) {
      chart.removeSeries(candleRef.current);
      candleRef.current = null;
    }
    if (lineRef.current) {
      chart.removeSeries(lineRef.current);
      lineRef.current = null;
    }

    const mapped = data.map((candle) => ({
      time: candle.time as unknown as import("lightweight-charts").Time,
      open: candle.open,
      high: candle.high,
      low: candle.low,
      close: candle.close,
    }));

    if (chartStyle === "candlestick") {
      const series = chartRef.current.addSeries(CandlestickSeries, {
        upColor: theme.upColor,
        downColor: theme.downColor,
        borderVisible: false,
        wickUpColor: theme.wickUpColor,
        wickDownColor: theme.wickDownColor,
      });
      series.setData(mapped);
      candleRef.current = series;
    } else {
      const series = chartRef.current.addSeries(LineSeries, {
        color: theme.lineColor,
        lineWidth: 2,
      });
      series.setData(
        mapped.map((candle) => ({
          time: candle.time,
          value: candle.close,
        })),
      );
      lineRef.current = series;
    }

    chartRef.current.timeScale().fitContent();
  }, [chartStyle, data, theme]);

  return (
    <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-zinc-100">Trading Chart</h3>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-lg border border-purple-900/30 p-1">
            {TIMEFRAMES.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => onTimeframeChange?.(value)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs",
                  timeframe === value
                    ? "bg-violet-500/15 text-violet-300"
                    : "text-zinc-500 hover:text-zinc-300",
                )}
              >
                {value}
              </button>
            ))}
          </div>

          <div className="flex gap-1 rounded-lg border border-purple-900/30 p-1">
            {(["candlestick", "line"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setChartStyle(value)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs capitalize",
                  chartStyle === value
                    ? "bg-violet-500/15 text-violet-300"
                    : "text-zinc-500 hover:text-zinc-300",
                )}
              >
                {value}
              </button>
            ))}
          </div>

          <select
            value={themeKey}
            onChange={(event) => setThemeKey(event.target.value as keyof typeof CHART_THEMES)}
            className="rounded-lg border border-purple-900/30 bg-zinc-900/70 px-2 py-1 text-xs text-zinc-300 outline-none"
          >
            <option value="violet">Violet</option>
            <option value="emerald">Emerald</option>
            <option value="cyan">Cyan</option>
          </select>
        </div>
      </div>

      <div ref={containerRef} className="w-full" />
      {loading && (
        <p className="py-8 text-center text-sm text-zinc-500">Loading chart...</p>
      )}
      {!loading && data.length === 0 && (
        <p className="py-16 text-center text-sm text-zinc-500">
          Chart data unavailable.
        </p>
      )}
    </div>
  );
}

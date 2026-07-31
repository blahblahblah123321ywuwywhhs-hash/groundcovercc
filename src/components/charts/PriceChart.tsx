"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CandlestickSeries,
  ColorType,
  createChart,
  type IChartApi,
  type ISeriesApi,
} from "lightweight-charts";
import type { OhlcvCandle } from "@/lib/types";

interface PriceChartProps {
  data: OhlcvCandle[];
}

export function PriceChart({ data }: PriceChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const [timeframe, setTimeframe] = useState<"5m" | "1h">("5m");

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
      rightPriceScale: {
        borderColor: "rgba(39, 39, 42, 0.8)",
      },
      timeScale: {
        borderColor: "rgba(39, 39, 42, 0.8)",
      },
      crosshair: {
        vertLine: { color: "rgba(139, 92, 246, 0.4)" },
        horzLine: { color: "rgba(139, 92, 246, 0.4)" },
      },
      width: containerRef.current.clientWidth,
      height: 360,
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: "#a78bfa",
      downColor: "#fb7185",
      borderVisible: false,
      wickUpColor: "#a78bfa",
      wickDownColor: "#fb7185",
    });

    chartRef.current = chart;
    seriesRef.current = series;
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
      seriesRef.current = null;
    };
  }, [initChart]);

  useEffect(() => {
    if (!seriesRef.current || data.length === 0) return;

    seriesRef.current.setData(
      data.map((candle) => ({
        time: candle.time as unknown as import("lightweight-charts").Time,
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
      })),
    );

    chartRef.current?.timeScale().fitContent();
  }, [data]);

  return (
    <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-zinc-100">Price Chart</h3>
        <div className="flex gap-1 rounded-lg border border-purple-900/30 p-1">
          {(["5m", "1h"] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setTimeframe(value)}
              className={`rounded-md px-2.5 py-1 text-xs ${
                timeframe === value
                  ? "bg-violet-500/15 text-violet-300"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              {value}
            </button>
          ))}
        </div>
      </div>
      <div ref={containerRef} className="w-full" />
      {data.length === 0 && (
        <p className="py-16 text-center text-sm text-zinc-500">
          Chart data unavailable for this pair.
        </p>
      )}
    </div>
  );
}

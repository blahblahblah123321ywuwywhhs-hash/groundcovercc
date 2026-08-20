"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  PriceScaleMode,
  createChart,
  type IChartApi,
  type ISeriesApi,
} from "lightweight-charts";
import { Maximize2, Minimize2, Settings2 } from "lucide-react";
import { CHART_TIMEFRAMES } from "@/lib/chart/timeframes";
import type { OhlcvCandle } from "@/lib/types";
import type { ChartStyle, ChartTheme, ChartTimeframe } from "@/lib/demo/types";
import { CHART_THEMES, DEFAULT_CHART_THEME } from "@/lib/demo/types";
import { cn } from "@/lib/utils";

interface TradingChartProps {
  data: OhlcvCandle[];
  timeframe: ChartTimeframe;
  onTimeframeChange?: (timeframe: ChartTimeframe) => void;
  loading?: boolean;
  height?: number;
  /** Flat layout inside trade terminal (no extra card chrome) */
  embedded?: boolean;
}

function computeSma(data: OhlcvCandle[], period: number) {
  if (data.length < period) return [];
  const points = [];
  for (let index = period - 1; index < data.length; index += 1) {
    const slice = data.slice(index - period + 1, index + 1);
    const average = slice.reduce((sum, candle) => sum + candle.close, 0) / period;
    points.push({
      time: data[index].time as unknown as import("lightweight-charts").Time,
      value: average,
    });
  }
  return points;
}

export function TradingChart({
  data,
  timeframe,
  onTimeframeChange,
  loading = false,
  height = 460,
  embedded = false,
}: TradingChartProps) {
  const shellRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const priceRef = useRef<ISeriesApi<"Candlestick"> | ISeriesApi<"Line"> | null>(null);
  const volumeRef = useRef<ISeriesApi<"Histogram"> | null>(null);
  const ma7Ref = useRef<ISeriesApi<"Line"> | null>(null);
  const ma25Ref = useRef<ISeriesApi<"Line"> | null>(null);

  const [chartStyle, setChartStyle] = useState<ChartStyle>("candlestick");
  const [themeKey, setThemeKey] = useState<keyof typeof CHART_THEMES>("violet");
  const [showVolume, setShowVolume] = useState(true);
  const [showMa7, setShowMa7] = useState(true);
  const [showMa25, setShowMa25] = useState(false);
  const [logScale, setLogScale] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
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
        vertLines: { color: showGrid ? "rgba(39, 39, 42, 0.5)" : "transparent" },
        horzLines: { color: showGrid ? "rgba(39, 39, 42, 0.5)" : "transparent" },
      },
      rightPriceScale: {
        borderColor: "rgba(39, 39, 42, 0.8)",
        scaleMargins: { top: 0.08, bottom: showVolume ? 0.28 : 0.05 },
      },
      timeScale: { borderColor: "rgba(39, 39, 42, 0.8)" },
      crosshair: { mode: CrosshairMode.Normal },
      width: containerRef.current.clientWidth,
      height: fullscreen ? Math.max(window.innerHeight - 180, 420) : height,
    });

    chartRef.current = chart;
  }, [fullscreen, height, showGrid, showVolume]);

  useEffect(() => {
    initChart();
    const onResize = () => {
      if (containerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: containerRef.current.clientWidth,
          height: fullscreen ? Math.max(window.innerHeight - 180, 420) : height,
        });
      }
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      chartRef.current?.remove();
      chartRef.current = null;
      priceRef.current = null;
      volumeRef.current = null;
      ma7Ref.current = null;
      ma25Ref.current = null;
    };
  }, [fullscreen, height, initChart]);

  useEffect(() => {
    if (!chartRef.current) return;
    const chart = chartRef.current;

    for (const series of [priceRef, volumeRef, ma7Ref, ma25Ref]) {
      if (series.current) {
        chart.removeSeries(series.current);
        series.current = null;
      }
    }

    const mapped = data.map((candle) => ({
      time: candle.time as unknown as import("lightweight-charts").Time,
      open: candle.open,
      high: candle.high,
      low: candle.low,
      close: candle.close,
    }));

    if (chartStyle === "candlestick") {
      const series = chart.addSeries(CandlestickSeries, {
        upColor: theme.upColor,
        downColor: theme.downColor,
        borderVisible: false,
        wickUpColor: theme.wickUpColor,
        wickDownColor: theme.wickDownColor,
      });
      series.setData(mapped);
      priceRef.current = series;
    } else {
      const series = chart.addSeries(LineSeries, {
        color: theme.lineColor,
        lineWidth: 2,
      });
      series.setData(mapped.map((candle) => ({ time: candle.time, value: candle.close })));
      priceRef.current = series;
    }

    if (showVolume && data.length > 0) {
      const volumeSeries = chart.addSeries(HistogramSeries, {
        priceFormat: { type: "volume" },
        priceScaleId: "volume",
      });
      chart.priceScale("volume").applyOptions({
        scaleMargins: { top: 0.82, bottom: 0 },
      });
      volumeSeries.setData(
        data.map((candle) => ({
          time: candle.time as unknown as import("lightweight-charts").Time,
          value: candle.volume,
          color:
            candle.close >= candle.open
              ? `${theme.upColor}55`
              : `${theme.downColor}55`,
        })),
      );
      volumeRef.current = volumeSeries;
    }

    if (showMa7) {
      const ma7 = chart.addSeries(LineSeries, {
        color: "#fbbf24",
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      ma7.setData(computeSma(data, 7));
      ma7Ref.current = ma7;
    }

    if (showMa25) {
      const ma25 = chart.addSeries(LineSeries, {
        color: "#38bdf8",
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      ma25.setData(computeSma(data, 25));
      ma25Ref.current = ma25;
    }

    chart.priceScale("right").applyOptions({
      mode: logScale ? PriceScaleMode.Logarithmic : PriceScaleMode.Normal,
      scaleMargins: { top: 0.08, bottom: showVolume ? 0.28 : 0.05 },
    });

    chart.timeScale().fitContent();
  }, [chartStyle, data, logScale, showGrid, showMa25, showMa7, showVolume, theme]);

  const toggleFullscreen = async () => {
    if (!shellRef.current) return;
    if (!document.fullscreenElement) {
      await shellRef.current.requestFullscreen();
      setFullscreen(true);
    } else {
      await document.exitFullscreen();
      setFullscreen(false);
    }
  };

  return (
    <div
      ref={shellRef}
      className={cn(
        embedded
          ? "rounded-lg border border-purple-900/20 bg-[#0a0a0f] p-3"
          : "rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4",
        fullscreen && "border-violet-500/30",
      )}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-zinc-100">
            {embedded ? "Price chart" : "TradingView Chart"}
          </h3>
          {!embedded && (
            <p className="text-[10px] text-zinc-500">Powered by TradingView Lightweight Charts</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-lg border border-purple-900/30 p-1">
            {CHART_TIMEFRAMES.map(({ label }) => (
              <button
                key={label}
                type="button"
                onClick={() => onTimeframeChange?.(label)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs",
                  timeframe === label
                    ? "bg-violet-500/15 text-violet-300"
                    : "text-zinc-500 hover:text-zinc-300",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setSettingsOpen((value) => !value)}
            className={cn(
              "rounded-lg border border-purple-900/30 p-2 text-zinc-400 transition hover:text-zinc-200",
              settingsOpen && "border-violet-500/40 text-violet-300",
            )}
            aria-label="Chart settings"
          >
            <Settings2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="rounded-lg border border-purple-900/30 p-2 text-zinc-400 transition hover:text-zinc-200"
            aria-label="Toggle fullscreen"
          >
            {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {settingsOpen && (
        <div className="mb-3 grid gap-3 rounded-lg border border-purple-900/25 bg-zinc-900/40 p-3 sm:grid-cols-2 lg:grid-cols-4">
          <SettingGroup label="Style">
            {(["candlestick", "line"] as const).map((value) => (
              <ToggleChip
                key={value}
                active={chartStyle === value}
                onClick={() => setChartStyle(value)}
                label={value}
              />
            ))}
          </SettingGroup>

          <SettingGroup label="Theme">
            <select
              value={themeKey}
              onChange={(event) =>
                setThemeKey(event.target.value as keyof typeof CHART_THEMES)
              }
              className="w-full rounded-md border border-purple-900/30 bg-zinc-900/70 px-2 py-1 text-xs text-zinc-300 outline-none"
            >
              <option value="violet">Violet</option>
              <option value="emerald">Emerald</option>
              <option value="cyan">Cyan</option>
            </select>
          </SettingGroup>

          <SettingGroup label="Overlays">
            <ToggleChip active={showVolume} onClick={() => setShowVolume((v) => !v)} label="Volume" />
            <ToggleChip active={showMa7} onClick={() => setShowMa7((v) => !v)} label="MA7" />
            <ToggleChip active={showMa25} onClick={() => setShowMa25((v) => !v)} label="MA25" />
          </SettingGroup>

          <SettingGroup label="Scale">
            <ToggleChip active={showGrid} onClick={() => setShowGrid((v) => !v)} label="Grid" />
            <ToggleChip active={logScale} onClick={() => setLogScale((v) => !v)} label="Log" />
          </SettingGroup>
        </div>
      )}

      <div ref={containerRef} className="w-full" />
      {loading && (
        <p className="py-8 text-center text-sm text-zinc-500">Loading chart...</p>
      )}
      {!loading && data.length === 0 && (
        <p className="py-16 text-center text-sm text-zinc-500">Chart data unavailable.</p>
      )}
    </div>
  );
}

function SettingGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <p className="text-[10px] font-medium uppercase tracking-wide text-zinc-500">{label}</p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function ToggleChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-md border px-2 py-1 text-[11px] capitalize transition",
        active
          ? "border-violet-500/40 bg-violet-500/15 text-violet-200"
          : "border-purple-900/30 text-zinc-500 hover:text-zinc-300",
      )}
    >
      {label}
    </button>
  );
}

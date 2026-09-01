"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  LineStyle,
  PriceScaleMode,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type MouseEventParams,
  type Time,
} from "lightweight-charts";
import { Eraser, Minus, Settings2, TrendingUp } from "lucide-react";
import { TVChartContainer, isTradingViewLibraryInstalled } from "@/components/charts/TVChartContainer";
import { computeMacd, computeRsi } from "@/lib/chart/indicators";
import { CHART_TIMEFRAMES } from "@/lib/chart/timeframes";
import {
  loadDemoChartDrawings,
  saveDemoChartDrawings,
  type DemoChartDrawings,
  type HorizontalLevel,
  type TrendLine,
} from "@/lib/demo/chart-drawings";
import { type ChartTheme } from "@/lib/demo/types";
import { useSettings } from "@/lib/settings/context";
import type { ChartTimeframe } from "@/lib/demo/types";
import type { OhlcvCandle } from "@/lib/types";
import { cn } from "@/lib/utils";

type DrawMode = "none" | "level" | "trendline";

const RSI_CHART_HEIGHT = 52;
const MACD_CHART_HEIGHT = 44;

interface DemoProChartProps {
  data: OhlcvCandle[];
  timeframe: ChartTimeframe;
  onTimeframeChange?: (timeframe: ChartTimeframe) => void;
  loading?: boolean;
  className?: string;
  /** Practice trades update candles in React — TV library cannot follow those live updates. */
  liveMarket?: boolean;
}

interface LineSegment {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
}

function computeSma(data: OhlcvCandle[], period: number) {
  if (data.length < period) return [];
  const points = [];
  for (let index = period - 1; index < data.length; index += 1) {
    const slice = data.slice(index - period + 1, index + 1);
    const average = slice.reduce((sum, candle) => sum + candle.close, 0) / period;
    points.push({
      time: data[index].time as unknown as Time,
      value: average,
    });
  }
  return points;
}

export function DemoProChart(props: DemoProChartProps) {
  const [engine, setEngine] = useState<"checking" | "tradingview" | "lightweight">("checking");

  useEffect(() => {
    if (props.liveMarket) {
      setEngine("lightweight");
      return;
    }
    isTradingViewLibraryInstalled().then((installed) => {
      setEngine(installed ? "tradingview" : "lightweight");
    });
  }, [props.liveMarket]);

  if (engine === "checking") {
    return (
      <div
        className={cn(
          "flex h-full min-h-0 items-center justify-center border-b border-purple-900/20 bg-app-chart text-sm text-zinc-500",
          props.className,
        )}
      >
        Loading chart…
      </div>
    );
  }

  if (engine === "tradingview") {
    return (
      <TVChartContainer
        symbol="GROUNDCOVER:DEMO"
        timeframe={props.timeframe}
        onTimeframeChange={props.onTimeframeChange}
        className={props.className}
        onUnavailable={() => setEngine("lightweight")}
      />
    );
  }

  return <DemoLightweightChart {...props} />;
}

function DemoLightweightChart({
  data,
  timeframe,
  onTimeframeChange,
  loading = false,
  className,
  liveMarket = false,
}: DemoProChartProps) {
  const shellRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const rsiRef = useRef<HTMLDivElement>(null);
  const macdRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<SVGSVGElement>(null);

  const mainChartRef = useRef<IChartApi | null>(null);
  const rsiChartRef = useRef<IChartApi | null>(null);
  const macdChartRef = useRef<IChartApi | null>(null);
  const candleRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const volumeRef = useRef<ISeriesApi<"Histogram"> | null>(null);
  const liveCandleCountRef = useRef(0);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showVolume, setShowVolume] = useState(false);
  const [showMa7, setShowMa7] = useState(false);
  const [showMa25, setShowMa25] = useState(false);
  const [showRsi, setShowRsi] = useState(false);
  const [showMacd, setShowMacd] = useState(false);
  const [logScale, setLogScale] = useState(false);
  const [drawMode, setDrawMode] = useState<DrawMode>("none");
  const [drawings, setDrawings] = useState<DemoChartDrawings>({ levels: [], trendlines: [] });
  const [pendingTrend, setPendingTrend] = useState<{ time: number; price: number } | null>(null);
  const [overlayLines, setOverlayLines] = useState<LineSegment[]>([]);

  const { settings } = useSettings();
  const theme = useMemo<ChartTheme>(() => {
    const { candle } = settings.terminalTheme;
    return {
      upColor: candle.up,
      downColor: candle.down,
      wickUpColor: candle.wickUp,
      wickDownColor: candle.wickDown,
      lineColor: settings.terminalTheme.text.accent,
    };
  }, [settings.terminalTheme]);
  const rsiData = useMemo(() => computeRsi(data), [data]);
  const macdData = useMemo(() => computeMacd(data), [data]);

  useEffect(() => {
    setDrawings(loadDemoChartDrawings());
  }, []);

  useEffect(() => {
    saveDemoChartDrawings(drawings);
  }, [drawings]);

  const syncCharts = useCallback((source: IChartApi, targets: IChartApi[]) => {
    source.timeScale().subscribeVisibleLogicalRangeChange((range) => {
      if (!range) return;
      targets.forEach((target) => target.timeScale().setVisibleLogicalRange(range));
    });
  }, []);

  const removeChart = (ref: React.MutableRefObject<IChartApi | null>) => {
    ref.current?.remove();
    ref.current = null;
  };

  const buildBaseOptions = (
    height: number,
    width: number,
    options?: { hideTimeScale?: boolean; hideLogo?: boolean },
  ) => ({
    layout: {
      background: { type: ColorType.Solid, color: "transparent" },
      textColor: "#71717a",
      ...(options?.hideLogo ? { attributionLogo: false } : {}),
    },
    grid: {
      vertLines: { color: "rgba(39, 39, 42, 0.35)" },
      horzLines: { color: "rgba(39, 39, 42, 0.35)" },
    },
    rightPriceScale: { borderColor: "rgba(39, 39, 42, 0.8)" },
    timeScale: {
      borderColor: "rgba(39, 39, 42, 0.8)",
      visible: !options?.hideTimeScale,
    },
    crosshair: { mode: CrosshairMode.Normal },
    width: Math.max(width, 1),
    height: Math.max(Math.round(height), 1),
  });

  const handleChartClickRef = useRef<(param: MouseEventParams<Time>) => void>(() => {});

  const handleChartClick = useCallback(
    (param: MouseEventParams<Time>) => {
      if (drawMode === "none" || !param.time || !param.point || !candleRef.current) return;
      const price = candleRef.current.coordinateToPrice(param.point.y);
      if (price == null) return;
      const time = param.time as unknown as number;

      if (drawMode === "level") {
        const level: HorizontalLevel = {
          id: crypto.randomUUID(),
          price: price as number,
          label: "Key level",
          color: "#fbbf24",
        };
        setDrawings((current) => ({ ...current, levels: [...current.levels, level] }));
        setDrawMode("none");
        return;
      }

      if (!pendingTrend) {
        setPendingTrend({ time, price: price as number });
        return;
      }

      const trend: TrendLine = {
        id: crypto.randomUUID(),
        time1: pendingTrend.time,
        price1: pendingTrend.price,
        time2: time,
        price2: price as number,
      };
      setDrawings((current) => ({ ...current, trendlines: [...current.trendlines, trend] }));
      setPendingTrend(null);
      setDrawMode("none");
    },
    [drawMode, pendingTrend],
  );

  handleChartClickRef.current = handleChartClick;

  const chartInitKey = `${timeframe}-${theme.upColor}-${showVolume}-${showMa7}-${showMa25}-${logScale}`;

  useEffect(() => {
    if (!mainRef.current || data.length === 0) return;

    removeChart(mainChartRef);
    candleRef.current = null;
    volumeRef.current = null;

    const container = mainRef.current;
    const chart = createChart(container, {
      ...buildBaseOptions(Math.max(container.clientHeight, 120), container.clientWidth),
      rightPriceScale: {
        borderColor: "rgba(39, 39, 42, 0.8)",
        scaleMargins: { top: 0.08, bottom: showVolume ? 0.28 : 0.05 },
      },
    });
    mainChartRef.current = chart;

    if (data.length > 0) {
      const mapped = data.map((candle) => ({
        time: candle.time as unknown as Time,
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
      }));

      const candles = chart.addSeries(CandlestickSeries, {
        upColor: theme.upColor,
        downColor: theme.downColor,
        borderVisible: false,
        wickUpColor: theme.wickUpColor,
        wickDownColor: theme.wickDownColor,
      });
      candles.setData(mapped);
      candleRef.current = candles;

      drawings.levels.forEach((level) => {
        candles.createPriceLine({
          price: level.price,
          color: level.color ?? "#fbbf24",
          lineWidth: 2,
          lineStyle: LineStyle.Solid,
          axisLabelVisible: true,
          title: level.label ?? "Level",
        });
      });

      if (showVolume) {
        const volumeSeries = chart.addSeries(HistogramSeries, {
          priceFormat: { type: "volume" },
          priceScaleId: "volume",
        });
        chart.priceScale("volume").applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
        volumeSeries.setData(
          data.map((candle) => ({
            time: candle.time as unknown as Time,
            value: candle.volume,
            color:
              candle.close >= candle.open ? `${theme.upColor}55` : `${theme.downColor}55`,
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
      }

      if (showMa25) {
        const ma25 = chart.addSeries(LineSeries, {
          color: "#38bdf8",
          lineWidth: 1,
          priceLineVisible: false,
          lastValueVisible: false,
        });
        ma25.setData(computeSma(data, 25));
      }

      chart.priceScale("right").applyOptions({
        mode: logScale ? PriceScaleMode.Logarithmic : PriceScaleMode.Normal,
        scaleMargins: { top: 0.08, bottom: showVolume ? 0.28 : 0.05 },
      });

      chart.timeScale().fitContent();
    }

    const resize = () => {
      if (!container || !mainChartRef.current) return;
      mainChartRef.current.applyOptions({
        width: Math.max(container.clientWidth, 1),
        height: Math.max(container.clientHeight, 120),
      });
    };

    const onClick = (param: MouseEventParams<Time>) => {
      handleChartClickRef.current(param);
    };
    chart.subscribeClick(onClick);

    const observer = new ResizeObserver(resize);
    observer.observe(container);
    window.addEventListener("resize", resize);
    resize();

    return () => {
      chart.unsubscribeClick(onClick);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      removeChart(mainChartRef);
      candleRef.current = null;
      volumeRef.current = null;
      liveCandleCountRef.current = 0;
    };
  }, [
    chartInitKey,
    data.length > 0,
    drawings.levels,
    theme,
  ]);

  useEffect(() => {
    if (!liveMarket || !candleRef.current || data.length === 0) return;

    const mapped = data.map((candle) => ({
      time: candle.time as unknown as Time,
      open: candle.open,
      high: candle.high,
      low: candle.low,
      close: candle.close,
    }));

    const volumeMapped = data.map((candle) => ({
      time: candle.time as unknown as Time,
      value: candle.volume,
      color:
        candle.close >= candle.open ? `${theme.upColor}55` : `${theme.downColor}55`,
    }));

    if (data.length !== liveCandleCountRef.current) {
      candleRef.current.setData(mapped);
      volumeRef.current?.setData(volumeMapped);
      liveCandleCountRef.current = data.length;
      mainChartRef.current?.timeScale().scrollToRealTime();
      return;
    }

    const last = data[data.length - 1];
    if (!last) return;

    candleRef.current.update({
      time: last.time as unknown as Time,
      open: last.open,
      high: last.high,
      low: last.low,
      close: last.close,
    });

    volumeRef.current?.update(volumeMapped[volumeMapped.length - 1]!);
  }, [data, liveMarket, theme.downColor, theme.upColor]);

  useEffect(() => {
    if (liveMarket || !candleRef.current || data.length === 0) return;

    candleRef.current.setData(
      data.map((candle) => ({
        time: candle.time as unknown as Time,
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
      })),
    );

    if (volumeRef.current) {
      volumeRef.current.setData(
        data.map((candle) => ({
          time: candle.time as unknown as Time,
          value: candle.volume,
          color:
            candle.close >= candle.open ? `${theme.upColor}55` : `${theme.downColor}55`,
        })),
      );
    }
  }, [data, liveMarket, theme.downColor, theme.upColor]);

  useEffect(() => {
    const container = mainRef.current;
    if (!container || !mainChartRef.current) return;

    const resize = () => {
      mainChartRef.current?.applyOptions({
        width: Math.max(container.clientWidth, 1),
        height: Math.max(container.clientHeight, 120),
      });
    };

    const observer = new ResizeObserver(resize);
    observer.observe(container);
    if (shellRef.current) observer.observe(shellRef.current);
    resize();

    return () => observer.disconnect();
  }, [showMacd, showRsi, showVolume, settingsOpen, drawMode]);

  useEffect(() => {
    if (!rsiRef.current || !showRsi) {
      removeChart(rsiChartRef);
      return;
    }
    removeChart(rsiChartRef);
    const container = rsiRef.current;
    const chart = createChart(
      container,
      buildBaseOptions(RSI_CHART_HEIGHT, container.clientWidth, {
        hideTimeScale: true,
        hideLogo: true,
      }),
    );
    rsiChartRef.current = chart;

    const rsiSeries = chart.addSeries(LineSeries, {
      color: "#c084fc",
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: false,
    });
    rsiSeries.setData(rsiData.map((point) => ({ time: point.time as unknown as Time, value: point.value })));
    rsiSeries.createPriceLine({ price: 70, color: "#52525b", lineWidth: 1, lineStyle: LineStyle.Dashed });
    rsiSeries.createPriceLine({ price: 30, color: "#52525b", lineWidth: 1, lineStyle: LineStyle.Dashed });
    chart.priceScale("right").applyOptions({ scaleMargins: { top: 0.1, bottom: 0.1 } });

    if (mainChartRef.current) syncCharts(mainChartRef.current, [chart]);

    const resize = () =>
      chart.applyOptions({
        width: Math.max(container.clientWidth, 1),
        height: RSI_CHART_HEIGHT,
      });
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    return () => {
      observer.disconnect();
      removeChart(rsiChartRef);
    };
  }, [rsiData, showRsi, syncCharts]);

  useEffect(() => {
    if (!macdRef.current || !showMacd) {
      removeChart(macdChartRef);
      return;
    }
    removeChart(macdChartRef);
    const container = macdRef.current;
    const chart = createChart(
      container,
      buildBaseOptions(MACD_CHART_HEIGHT, container.clientWidth, {
        hideTimeScale: true,
        hideLogo: true,
      }),
    );
    macdChartRef.current = chart;

    const histogram = chart.addSeries(HistogramSeries, {
      priceFormat: { type: "price", precision: 6, minMove: 0.000001 },
    });
    histogram.setData(
      macdData.map((point) => ({
        time: point.time as unknown as Time,
        value: point.histogram,
        color: point.histogram >= 0 ? "#34d39988" : "#fb718588",
      })),
    );

    const macdLine = chart.addSeries(LineSeries, {
      color: "#22d3ee",
      lineWidth: 1,
      priceLineVisible: false,
      lastValueVisible: false,
    });
    macdLine.setData(macdData.map((point) => ({ time: point.time as unknown as Time, value: point.macd })));

    const signalLine = chart.addSeries(LineSeries, {
      color: "#fbbf24",
      lineWidth: 1,
      priceLineVisible: false,
      lastValueVisible: false,
    });
    signalLine.setData(macdData.map((point) => ({ time: point.time as unknown as Time, value: point.signal })));

    if (mainChartRef.current) syncCharts(mainChartRef.current, [chart]);

    const resize = () =>
      chart.applyOptions({
        width: Math.max(container.clientWidth, 1),
        height: MACD_CHART_HEIGHT,
      });
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    return () => {
      observer.disconnect();
      removeChart(macdChartRef);
    };
  }, [macdData, showMacd, syncCharts]);

  const projectTrendlines = useCallback(() => {
    const chart = mainChartRef.current;
    const series = candleRef.current;
    if (!chart || !series || !mainRef.current) {
      setOverlayLines([]);
      return;
    }

    const timeScale = chart.timeScale();
    const segments = drawings.trendlines
      .map((line) => {
        const x1 = timeScale.timeToCoordinate(line.time1 as unknown as Time);
        const x2 = timeScale.timeToCoordinate(line.time2 as unknown as Time);
        const y1 = series.priceToCoordinate(line.price1);
        const y2 = series.priceToCoordinate(line.price2);
        if (x1 == null || x2 == null || y1 == null || y2 == null) return null;
        return {
          id: line.id,
          x1: x1 as number,
          y1: y1 as number,
          x2: x2 as number,
          y2: y2 as number,
          color: "#a78bfa",
        };
      })
      .filter((segment): segment is LineSegment => segment != null);

    setOverlayLines(segments);
  }, [drawings.trendlines]);

  useEffect(() => {
    projectTrendlines();
    const chart = mainChartRef.current;
    if (!chart) return;

    const redraw = () => projectTrendlines();
    chart.timeScale().subscribeVisibleLogicalRangeChange(redraw);
    window.addEventListener("resize", redraw);
    return () => {
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(redraw);
      window.removeEventListener("resize", redraw);
    };
  }, [projectTrendlines, data]);

  const clearDrawings = () => {
    setDrawings({ levels: [], trendlines: [] });
    setPendingTrend(null);
    setDrawMode("none");
  };

  return (
    <div
      ref={shellRef}
      className={cn(
        "relative isolate flex h-full min-h-0 flex-col overflow-hidden border-b border-purple-900/20 bg-app-chart",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-purple-900/20 px-2 py-1">
        <div className="flex flex-wrap items-center gap-1">
          {CHART_TIMEFRAMES.map(({ label }) => (
            <button
              key={label}
              type="button"
              onClick={() => onTimeframeChange?.(label)}
              className={cn(
                "rounded-md px-2.5 py-1 text-[11px] font-medium",
                timeframe === label
                  ? "bg-violet-500/15 text-violet-300"
                  : "text-zinc-500 hover:bg-zinc-900/60 hover:text-zinc-300",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <ToolButton
            active={drawMode === "level"}
            label="Level"
            icon={<Minus className="h-3.5 w-3.5" />}
            onClick={() => {
              setDrawMode((mode) => (mode === "level" ? "none" : "level"));
              setPendingTrend(null);
            }}
          />
          <ToolButton
            active={drawMode === "trendline"}
            label="Trend"
            icon={<TrendingUp className="h-3.5 w-3.5" />}
            onClick={() => {
              setDrawMode((mode) => (mode === "trendline" ? "none" : "trendline"));
              setPendingTrend(null);
            }}
          />
          <ToolButton
            active={false}
            label="Clear"
            icon={<Eraser className="h-3.5 w-3.5" />}
            onClick={clearDrawings}
          />
          <button
            type="button"
            onClick={() => setSettingsOpen((value) => !value)}
            className={cn(
              "rounded-md border border-purple-900/30 p-1.5 text-zinc-400 hover:text-zinc-200",
              settingsOpen && "border-violet-500/40 text-violet-300",
            )}
            aria-label="Chart studies"
          >
            <Settings2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {settingsOpen && (
        <div className="flex flex-wrap gap-1.5 border-b border-purple-900/20 px-2 py-1">
          <StudyChip active={showVolume} label="Volume" onClick={() => setShowVolume((v) => !v)} />
          <StudyChip active={showMa7} label="MA7" onClick={() => setShowMa7((v) => !v)} />
          <StudyChip active={showMa25} label="MA25" onClick={() => setShowMa25((v) => !v)} />
          <StudyChip active={showRsi} label="RSI" onClick={() => setShowRsi((v) => !v)} />
          <StudyChip active={showMacd} label="MACD" onClick={() => setShowMacd((v) => !v)} />
          <StudyChip active={logScale} label="Log scale" onClick={() => setLogScale((v) => !v)} />
        </div>
      )}

      {(drawMode !== "none" || pendingTrend) && (
        <p className="border-b border-violet-500/20 bg-violet-500/10 px-2 py-1 text-[10px] text-violet-200">
          {drawMode === "level" && "Click the chart to place a horizontal key level."}
          {drawMode === "trendline" && !pendingTrend && "Click start point, then click end point for trendline."}
          {pendingTrend && "Select the second point to finish the trendline."}
        </p>
      )}

      <div className="relative min-h-0 flex-1 overflow-hidden">
        <div ref={mainRef} className="h-full w-full overflow-hidden" />
        <svg
          ref={overlayRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden
        >
          {overlayLines.map((line) => (
            <line
              key={line.id}
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke={line.color}
              strokeWidth={2}
            />
          ))}
        </svg>
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-app-chart/80 text-sm text-zinc-500">
            Loading chart…
          </div>
        )}
        {!loading && data.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-zinc-500">
            Chart data unavailable.
          </div>
        )}
      </div>

      {showRsi && (
        <div className="shrink-0 overflow-hidden border-t border-purple-900/20">
          <p className="px-2 py-0.5 text-[9px] uppercase tracking-wide text-zinc-600">RSI (14)</p>
          <div ref={rsiRef} className="h-[52px] w-full overflow-hidden" />
        </div>
      )}

      {showMacd && (
        <div className="shrink-0 overflow-hidden border-t border-purple-900/20">
          <p className="px-2 py-0.5 text-[9px] uppercase tracking-wide text-zinc-600">MACD</p>
          <div ref={macdRef} className="h-[44px] w-full overflow-hidden" />
        </div>
      )}
    </div>
  );
}

function ToolButton({
  label,
  icon,
  active,
  onClick,
}: {
  label: string;
  icon: ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] transition",
        active
          ? "border-violet-500/40 bg-violet-500/15 text-violet-200"
          : "border-purple-900/30 text-zinc-500 hover:text-zinc-300",
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function StudyChip({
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
        "rounded-md border px-2 py-1 text-[11px] transition",
        active
          ? "border-violet-500/40 bg-violet-500/15 text-violet-200"
          : "border-purple-900/30 text-zinc-500 hover:text-zinc-300",
      )}
    >
      {label}
    </button>
  );
}

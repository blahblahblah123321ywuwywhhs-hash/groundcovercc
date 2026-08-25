"use client";

import { useEffect, useRef, useState } from "react";
import {
  chartTimeframeToTvResolution,
  createGroundcoverDatafeed,
  tvResolutionToChartTimeframe,
} from "@/lib/chart/tradingview-datafeed";
import type { ChartTimeframe } from "@/lib/demo/types";
import { cn } from "@/lib/utils";

const LIBRARY_PATH = "/charting_library/";
const LIBRARY_SCRIPT = `${LIBRARY_PATH}charting_library.standalone.js`;

interface TVChartContainerProps {
  symbol?: string;
  timeframe: ChartTimeframe;
  onTimeframeChange?: (timeframe: ChartTimeframe) => void;
  className?: string;
  onUnavailable?: () => void;
}

type TvWidget = {
  remove: () => void;
  onChartReady: (callback: () => void) => void;
  chart: () => {
    setResolution: (resolution: string, callback?: () => void) => void;
    onIntervalChanged: () => { subscribe: (arg: null, handler: (interval: string) => void) => void };
  };
};

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[data-tv-library="true"]`);
    if (existing) {
      resolve();
      return;
    }

    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.dataset.tvLibrary = "true";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("TradingView library script failed to load."));
    document.head.appendChild(script);
  });
}

async function libraryAvailable(): Promise<boolean> {
  try {
    const response = await fetch(LIBRARY_SCRIPT, { method: "HEAD" });
    return response.ok;
  } catch {
    return false;
  }
}

export function TVChartContainer({
  symbol = "GROUNDCOVER:DEMO",
  timeframe,
  onTimeframeChange,
  className,
  onUnavailable,
}: TVChartContainerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<TvWidget | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let cancelled = false;

    async function mountWidget() {
      const available = await libraryAvailable();
      if (!available) {
        if (!cancelled) {
          setStatus("error");
          onUnavailable?.();
        }
        return;
      }

      try {
        await loadScript(LIBRARY_SCRIPT);
        if (cancelled || !containerRef.current) return;

        const TradingView = (window as Window & { TradingView?: { widget: new (options: Record<string, unknown>) => TvWidget } }).TradingView;
        if (!TradingView?.widget) {
          throw new Error("TradingView widget constructor missing.");
        }

        widgetRef.current?.remove();

        const widget = new TradingView.widget({
          symbol,
          interval: chartTimeframeToTvResolution(timeframe),
          container: containerRef.current,
          library_path: LIBRARY_PATH,
          locale: "en",
          theme: "dark",
          autosize: true,
          timezone: "Etc/UTC",
          datafeed: createGroundcoverDatafeed(),
          disabled_features: [
            "header_symbol_search",
            "symbol_search_hot_key",
            "header_compare",
          ],
          enabled_features: ["study_templates", "side_toolbar_in_fullscreen_mode"],
          overrides: {
            "paneProperties.background": "#07070c",
            "paneProperties.backgroundType": "solid",
            "mainSeriesProperties.candleStyle.upColor": "#34d399",
            "mainSeriesProperties.candleStyle.downColor": "#fb7185",
            "mainSeriesProperties.candleStyle.borderUpColor": "#34d399",
            "mainSeriesProperties.candleStyle.borderDownColor": "#fb7185",
            "mainSeriesProperties.candleStyle.wickUpColor": "#34d399",
            "mainSeriesProperties.candleStyle.wickDownColor": "#fb7185",
          },
        });

        widgetRef.current = widget;

        widget.onChartReady(() => {
          if (cancelled) return;
          setStatus("ready");

          widget.chart().onIntervalChanged().subscribe(null, (interval: string) => {
            onTimeframeChange?.(tvResolutionToChartTimeframe(interval));
          });
        });
      } catch {
        if (!cancelled) {
          setStatus("error");
          onUnavailable?.();
        }
      }
    }

    mountWidget();

    return () => {
      cancelled = true;
      widgetRef.current?.remove();
      widgetRef.current = null;
    };
  }, [onTimeframeChange, onUnavailable, symbol]);

  useEffect(() => {
    const widget = widgetRef.current;
    if (!widget || status !== "ready") return;
    widget.chart().setResolution(chartTimeframeToTvResolution(timeframe));
  }, [timeframe, status]);

  if (status === "error") return null;

  return (
    <div
      className={cn(
        "relative flex h-full min-h-0 flex-col overflow-hidden bg-[#07070c]",
        className,
      )}
    >
      {status === "loading" && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#07070c] text-sm text-zinc-500">
          Loading TradingView…
        </div>
      )}
      <div ref={containerRef} className="h-full w-full min-h-0 flex-1" />
    </div>
  );
}

export async function isTradingViewLibraryInstalled(): Promise<boolean> {
  return libraryAvailable();
}

import type { ChartTimeframe } from "@/lib/demo/types";

type OnReadyCallback = (config: Record<string, unknown>) => void;
type HistoryCallback = (bars: unknown, meta: { noData: boolean }) => void;
type ResolveCallback = (symbolInfo: Record<string, unknown>) => void;
type ErrorCallback = (reason: string) => void;

const TIMEFRAME_TO_TV: Record<ChartTimeframe, string> = {
  "1s": "1S",
  "1m": "1",
  "5m": "5",
  "15m": "15",
  "1h": "60",
  "4h": "240",
  "1D": "1D",
};

const TV_TO_TIMEFRAME: Record<string, ChartTimeframe> = {
  "1S": "1s",
  "1": "1m",
  "5": "5m",
  "15": "15m",
  "60": "1h",
  "240": "4h",
  "1D": "1D",
  D: "1D",
};

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    const json = (await response.json().catch(() => ({}))) as { error?: string; errmsg?: string };
    throw new Error(json.error ?? json.errmsg ?? `Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export function chartTimeframeToTvResolution(timeframe: ChartTimeframe): string {
  return TIMEFRAME_TO_TV[timeframe] ?? "5";
}

export function tvResolutionToChartTimeframe(resolution: string): ChartTimeframe {
  return TV_TO_TIMEFRAME[resolution] ?? "5m";
}

export function createGroundcoverDatafeed() {
  return {
    onReady: (callback: OnReadyCallback) => {
      fetchJson<Record<string, unknown>>("/api/tv/config")
        .then((config) => {
          callback(config);
        })
        .catch(() => {
          callback({
            supported_resolutions: ["5", "15", "60", "240", "1D"],
            supports_search: false,
          });
        });
    },

    resolveSymbol: (
      symbolName: string,
      onResolve: ResolveCallback,
      onError: ErrorCallback,
    ) => {
      fetchJson<Record<string, unknown>>(`/api/tv/symbols?symbol=${encodeURIComponent(symbolName)}`)
        .then(onResolve)
        .catch((error: Error) => onError(error.message));
    },

    getBars: (
      symbolInfo: { name?: string; ticker?: string },
      resolution: string,
      periodParams: { from: number; to: number; firstDataRequest: boolean },
      onResult: HistoryCallback,
      onError: ErrorCallback,
    ) => {
      const symbol = symbolInfo.name ?? symbolInfo.ticker ?? "GROUNDCOVER:DEMO";
      const query = new URLSearchParams({
        symbol,
        resolution,
        from: String(periodParams.from),
        to: String(periodParams.to),
      });

      fetchJson<{ s: string; t?: number[]; o?: number[]; h?: number[]; l?: number[]; c?: number[]; v?: number[] }>(
        `/api/tv/history?${query.toString()}`,
      )
        .then((payload) => {
          if (payload.s !== "ok" || !payload.t?.length) {
            onResult([], { noData: true });
            return;
          }

          const bars = payload.t.map((time, index) => ({
            time: time * 1000,
            open: payload.o?.[index] ?? 0,
            high: payload.h?.[index] ?? 0,
            low: payload.l?.[index] ?? 0,
            close: payload.c?.[index] ?? 0,
            volume: payload.v?.[index] ?? 0,
          }));

          onResult(bars, { noData: false });
        })
        .catch((error: Error) => onError(error.message));
    },

    searchSymbols: () => {
      /* single-symbol terminal pages */
    },

    subscribeBars: () => {
      /* realtime optional later */
    },

    unsubscribeBars: () => {
      /* realtime optional later */
    },
  };
}

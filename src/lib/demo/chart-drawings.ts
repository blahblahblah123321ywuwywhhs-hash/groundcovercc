export interface HorizontalLevel {
  id: string;
  price: number;
  label?: string;
  color?: string;
}

export interface TrendLine {
  id: string;
  time1: number;
  price1: number;
  time2: number;
  price2: number;
}

export interface DemoChartDrawings {
  levels: HorizontalLevel[];
  trendlines: TrendLine[];
}

const STORAGE_KEY = "groundcover-demo-chart-drawings";

export function loadDemoChartDrawings(): DemoChartDrawings {
  if (typeof window === "undefined") {
    return { levels: [], trendlines: [] };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { levels: [], trendlines: [] };
    return JSON.parse(raw) as DemoChartDrawings;
  } catch {
    return { levels: [], trendlines: [] };
  }
}

export function saveDemoChartDrawings(drawings: DemoChartDrawings): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(drawings));
}

export type DemoPanelId =
  | "chart"
  | "tokenStrip"
  | "holderBoard"
  | "bubbleMap"
  | "insights"
  | "trade";

export interface DemoLayoutConfig {
  order: DemoPanelId[];
  hidden: DemoPanelId[];
}

export const DEMO_PANEL_LABELS: Record<DemoPanelId, string> = {
  chart: "Chart",
  tokenStrip: "Token strip",
  holderBoard: "Holder board",
  bubbleMap: "Bubble map",
  insights: "Insights",
  trade: "Trade panel",
};

export const DEFAULT_DEMO_LAYOUT: DemoLayoutConfig = {
  order: ["tokenStrip", "chart", "holderBoard", "trade", "insights", "bubbleMap"],
  hidden: [],
};

const STORAGE_KEY = "groundcover-demo-layout";

const ALL_PANEL_IDS: DemoPanelId[] = [
  "chart",
  "tokenStrip",
  "holderBoard",
  "trade",
  "insights",
  "bubbleMap",
];

export function loadDemoLayout(): DemoLayoutConfig {
  if (typeof window === "undefined") return DEFAULT_DEMO_LAYOUT;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DEMO_LAYOUT;
    const parsed = JSON.parse(raw) as Partial<DemoLayoutConfig>;
    const order = (parsed.order ?? DEFAULT_DEMO_LAYOUT.order).filter((id): id is DemoPanelId =>
      ALL_PANEL_IDS.includes(id as DemoPanelId),
    );
    const hidden = (parsed.hidden ?? []).filter((id): id is DemoPanelId =>
      ALL_PANEL_IDS.includes(id as DemoPanelId),
    );
    const mergedOrder = [...new Set([...order, ...DEFAULT_DEMO_LAYOUT.order])];
    return {
      order: mergedOrder.length ? mergedOrder : DEFAULT_DEMO_LAYOUT.order,
      hidden,
    };
  } catch {
    return DEFAULT_DEMO_LAYOUT;
  }
}

export function saveDemoLayout(config: DemoLayoutConfig): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export function isPanelVisible(config: DemoLayoutConfig, id: DemoPanelId): boolean {
  return !config.hidden.includes(id);
}

export type DemoPanelColumn = "main" | "side";

export const DEMO_PANEL_COLUMN: Record<DemoPanelId, DemoPanelColumn> = {
  chart: "main",
  tokenStrip: "main",
  holderBoard: "main",
  trade: "side",
  insights: "side",
  bubbleMap: "side",
};

export function visiblePanelsInColumn(
  config: DemoLayoutConfig,
  column: DemoPanelColumn,
): DemoPanelId[] {
  return config.order.filter(
    (id) => DEMO_PANEL_COLUMN[id] === column && isPanelVisible(config, id),
  );
}

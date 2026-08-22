export type DemoPanelId =
  | "chart"
  | "tokenStrip"
  | "holderBoard"
  | "bubbleMap"
  | "insights"
  | "trade";

/** Panels pinned outside the draggable grid (always visible). */
export const PINNED_DEMO_PANELS: DemoPanelId[] = ["tokenStrip"];

export interface DemoPanelPlacement {
  id: DemoPanelId;
  col: number;
  row: number;
  colSpan: number;
  rowSpan: number;
  hidden?: boolean;
}

export interface DemoLayoutConfig {
  version: 6;
  panels: DemoPanelPlacement[];
}

export const DEMO_PANEL_LABELS: Record<DemoPanelId, string> = {
  chart: "Chart",
  tokenStrip: "Token strip",
  holderBoard: "Holder board",
  bubbleMap: "Bubble map",
  insights: "Insights",
  trade: "Trade panel",
};

export const GRID_COLS = 12;
/** Fixed row height used only while customizing (drag snap). */
export const GRID_ROW_PX = 24;

export const PANEL_MIN_SIZE: Record<DemoPanelId, { colSpan: number; rowSpan: number }> = {
  tokenStrip: { colSpan: 4, rowSpan: 2 },
  chart: { colSpan: 4, rowSpan: 8 },
  holderBoard: { colSpan: 4, rowSpan: 5 },
  trade: { colSpan: 3, rowSpan: 4 },
  insights: { colSpan: 3, rowSpan: 2 },
  bubbleMap: { colSpan: 3, rowSpan: 2 },
};

/** Default Axiom-style terminal: tall chart, positions strip, compact right rail. */
export const DEFAULT_DEMO_LAYOUT: DemoLayoutConfig = {
  version: 6,
  panels: [
    { id: "tokenStrip", col: 1, row: 1, colSpan: 12, rowSpan: 2, hidden: false },
    { id: "chart", col: 1, row: 1, colSpan: 8, rowSpan: 16 },
    { id: "holderBoard", col: 1, row: 17, colSpan: 8, rowSpan: 5 },
    { id: "trade", col: 9, row: 1, colSpan: 4, rowSpan: 6 },
    { id: "bubbleMap", col: 9, row: 7, colSpan: 4, rowSpan: 13 },
    { id: "insights", col: 9, row: 20, colSpan: 4, rowSpan: 2 },
  ],
};

const STORAGE_KEY = "groundcover-demo-layout-v6";
const ALL_PANEL_IDS: DemoPanelId[] = [
  "chart",
  "tokenStrip",
  "holderBoard",
  "trade",
  "insights",
  "bubbleMap",
];

interface LegacyLayoutConfig {
  order?: DemoPanelId[];
  hidden?: DemoPanelId[];
  version?: number;
  panels?: DemoPanelPlacement[];
}

function clampSpan(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function clampCol(col: number, colSpan: number): number {
  return Math.max(1, Math.min(GRID_COLS - colSpan + 1, col));
}

export function normalizePanelPlacement(panel: DemoPanelPlacement): DemoPanelPlacement {
  const mins = PANEL_MIN_SIZE[panel.id];
  const colSpan = clampSpan(panel.colSpan, mins.colSpan, GRID_COLS);
  const rowSpan = clampSpan(panel.rowSpan, mins.rowSpan, 48);
  return {
    ...panel,
    col: clampCol(panel.col, colSpan),
    row: Math.max(1, panel.row),
    colSpan,
    rowSpan,
  };
}

export function normalizeLayout(config: DemoLayoutConfig): DemoLayoutConfig {
  const byId = new Map<DemoPanelId, DemoPanelPlacement>();

  for (const panel of config.panels) {
    if (!ALL_PANEL_IDS.includes(panel.id)) continue;
    byId.set(panel.id, normalizePanelPlacement(panel));
  }

  for (const id of ALL_PANEL_IDS) {
    if (!byId.has(id)) {
      const fallback = DEFAULT_DEMO_LAYOUT.panels.find((panel) => panel.id === id);
      if (fallback) byId.set(id, normalizePanelPlacement({ ...fallback }));
    }
  }

  return {
    version: 6,
    panels: ALL_PANEL_IDS.map((id) => byId.get(id)!),
  };
}

function migrateLegacyLayout(legacy: LegacyLayoutConfig): DemoLayoutConfig {
  if (legacy.panels?.length) {
    return normalizeLayout({ version: 6, panels: legacy.panels });
  }
  const hidden = new Set(legacy.hidden ?? []);
  const panels = DEFAULT_DEMO_LAYOUT.panels.map((panel) => ({
    ...panel,
    hidden: hidden.has(panel.id),
  }));
  return normalizeLayout({ version: 6, panels });
}

export function loadDemoLayout(): DemoLayoutConfig {
  if (typeof window === "undefined") return DEFAULT_DEMO_LAYOUT;
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ??
      localStorage.getItem("groundcover-demo-layout-v3") ??
      localStorage.getItem("groundcover-demo-layout");
    if (!raw) return DEFAULT_DEMO_LAYOUT;
    const parsed = JSON.parse(raw) as DemoLayoutConfig | LegacyLayoutConfig;
    if ("panels" in parsed && parsed.panels?.length) {
      if ("version" in parsed && parsed.version === 6) {
        return normalizeLayout({ version: 6, panels: parsed.panels });
      }
      return DEFAULT_DEMO_LAYOUT;
    }
    return migrateLegacyLayout(parsed as LegacyLayoutConfig);
  } catch {
    return DEFAULT_DEMO_LAYOUT;
  }
}

export function saveDemoLayout(config: DemoLayoutConfig): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeLayout(config)));
}

export function isPanelVisible(config: DemoLayoutConfig, id: DemoPanelId): boolean {
  if (PINNED_DEMO_PANELS.includes(id)) return true;
  const panel = config.panels.find((entry) => entry.id === id);
  return panel ? !panel.hidden : false;
}

export function visiblePanels(config: DemoLayoutConfig): DemoPanelPlacement[] {
  return config.panels.filter(
    (panel) => !panel.hidden && !PINNED_DEMO_PANELS.includes(panel.id),
  );
}

export function hiddenPanels(config: DemoLayoutConfig): DemoPanelPlacement[] {
  return config.panels.filter(
    (panel) => panel.hidden && !PINNED_DEMO_PANELS.includes(panel.id),
  );
}

export function updatePanelPlacement(
  config: DemoLayoutConfig,
  id: DemoPanelId,
  patch: Partial<DemoPanelPlacement>,
): DemoLayoutConfig {
  return normalizeLayout({
    version: 6,
    panels: config.panels.map((panel) =>
      panel.id === id ? normalizePanelPlacement({ ...panel, ...patch }) : panel,
    ),
  });
}

export function showPanel(
  config: DemoLayoutConfig,
  id: DemoPanelId,
  placement?: Partial<DemoPanelPlacement>,
): DemoLayoutConfig {
  const maxRow = visiblePanels(config).reduce(
    (max, panel) => Math.max(max, panel.row + panel.rowSpan - 1),
    1,
  );
  const mins = PANEL_MIN_SIZE[id];
  const existing = config.panels.find((panel) => panel.id === id);
  return updatePanelPlacement(config, id, {
    hidden: false,
    col: placement?.col ?? 1,
    row: placement?.row ?? maxRow + 1,
    colSpan: placement?.colSpan ?? existing?.colSpan ?? mins.colSpan,
    rowSpan: placement?.rowSpan ?? existing?.rowSpan ?? mins.rowSpan,
  });
}

export function hidePanel(config: DemoLayoutConfig, id: DemoPanelId): DemoLayoutConfig {
  if (PINNED_DEMO_PANELS.includes(id)) return config;
  return updatePanelPlacement(config, id, { hidden: true });
}

export function gridRowCount(config: DemoLayoutConfig): number {
  return visiblePanels(config).reduce(
    (max, panel) => Math.max(max, panel.row + panel.rowSpan - 1),
    1,
  );
}

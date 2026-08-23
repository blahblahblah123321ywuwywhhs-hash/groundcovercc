export type DemoPanelId =
  | "chart"
  | "tokenStrip"
  | "holderBoard"
  | "bubbleMap"
  | "rightRail"
  | "socials"
  | "trade";

export type HolderBoardTabId = "positions" | "orders" | "holders" | "traders" | "dev";

export interface HolderBoardTabConfig {
  id: HolderBoardTabId;
  hidden?: boolean;
}

export const HOLDER_BOARD_TAB_LABELS: Record<HolderBoardTabId, string> = {
  positions: "Positions",
  orders: "Orders",
  holders: "Holders",
  traders: "Top Traders",
  dev: "Dev Tokens",
};

export const DEFAULT_HOLDER_BOARD_TABS: HolderBoardTabConfig[] = [
  { id: "positions" },
  { id: "orders" },
  { id: "holders" },
  { id: "traders" },
  { id: "dev" },
];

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
  version: 16;
  panels: DemoPanelPlacement[];
  holderBoardTabs: HolderBoardTabConfig[];
}

export const DEMO_PANEL_LABELS: Record<DemoPanelId, string> = {
  chart: "Chart",
  tokenStrip: "Token strip",
  holderBoard: "Holder board",
  bubbleMap: "Insight X",
  rightRail: "Trade + Insight X",
  socials: "Socials",
  trade: "Trade panel",
};

export const GRID_COLS = 12;
/** Fixed row height used only while customizing (drag snap). */
export const GRID_ROW_PX = 24;

export const PANEL_MIN_SIZE: Record<DemoPanelId, { colSpan: number; rowSpan: number }> = {
  tokenStrip: { colSpan: 4, rowSpan: 2 },
  chart: { colSpan: 4, rowSpan: 8 },
  holderBoard: { colSpan: 4, rowSpan: 5 },
  trade: { colSpan: 3, rowSpan: 6 },
  socials: { colSpan: 3, rowSpan: 2 },
  bubbleMap: { colSpan: 3, rowSpan: 3 },
  rightRail: { colSpan: 3, rowSpan: 10 },
};

/**
 * Default terminal: chart + positions left; unified right rail (trade, bubble, socials bottom).
 */
export const DEFAULT_DEMO_LAYOUT: DemoLayoutConfig = {
  version: 16,
  holderBoardTabs: DEFAULT_HOLDER_BOARD_TABS.map((tab) => ({ ...tab })),
  panels: [
    { id: "tokenStrip", col: 1, row: 1, colSpan: 12, rowSpan: 2, hidden: false },
    { id: "chart", col: 1, row: 1, colSpan: 8, rowSpan: 13 },
    { id: "rightRail", col: 9, row: 1, colSpan: 4, rowSpan: 20 },
    { id: "holderBoard", col: 1, row: 14, colSpan: 8, rowSpan: 7 },
    { id: "trade", col: 9, row: 1, colSpan: 4, rowSpan: 13, hidden: true },
    { id: "bubbleMap", col: 9, row: 14, colSpan: 4, rowSpan: 7, hidden: true },
    { id: "socials", col: 9, row: 20, colSpan: 4, rowSpan: 2, hidden: true },
  ],
};

const STORAGE_KEY = "groundcover-demo-layout-v16";
const RIGHT_COLUMN_START = 9;
const ALL_PANEL_IDS: DemoPanelId[] = [
  "chart",
  "tokenStrip",
  "holderBoard",
  "trade",
  "rightRail",
  "socials",
  "bubbleMap",
];

interface LegacyLayoutConfig {
  order?: DemoPanelId[];
  hidden?: DemoPanelId[];
  version?: number;
  panels?: DemoPanelPlacement[];
  holderBoardTabs?: HolderBoardTabConfig[];
}

const ALL_HOLDER_BOARD_TAB_IDS: HolderBoardTabId[] = [
  "positions",
  "orders",
  "holders",
  "traders",
  "dev",
];

function normalizeHolderBoardTabs(tabs?: HolderBoardTabConfig[]): HolderBoardTabConfig[] {
  const byId = new Map<HolderBoardTabId, HolderBoardTabConfig>();

  for (const tab of tabs ?? []) {
    if (!ALL_HOLDER_BOARD_TAB_IDS.includes(tab.id)) continue;
    byId.set(tab.id, { id: tab.id, hidden: tab.hidden });
  }

  for (const id of ALL_HOLDER_BOARD_TAB_IDS) {
    if (!byId.has(id)) {
      byId.set(id, { id, hidden: false });
    }
  }

  const ordered = tabs?.length
    ? [
        ...tabs
          .map((tab) => byId.get(tab.id))
          .filter((tab): tab is HolderBoardTabConfig => Boolean(tab)),
        ...ALL_HOLDER_BOARD_TAB_IDS.filter((id) => !tabs.some((tab) => tab.id === id)).map((id) => byId.get(id)!),
      ]
    : ALL_HOLDER_BOARD_TAB_IDS.map((id) => byId.get(id)!);

  const seen = new Set<HolderBoardTabId>();
  return ordered.filter((tab) => {
    if (seen.has(tab.id)) return false;
    seen.add(tab.id);
    return true;
  });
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

function sanitizeLegacyPanel(panel: DemoPanelPlacement): DemoPanelPlacement | null {
  if (panel.id === ("insights" as DemoPanelId)) return null;
  if (!ALL_PANEL_IDS.includes(panel.id)) return null;
  return normalizePanelPlacement(panel);
}

export function normalizeLayout(config: DemoLayoutConfig): DemoLayoutConfig {
  const byId = new Map<DemoPanelId, DemoPanelPlacement>();

  for (const panel of config.panels) {
    const sanitized = sanitizeLegacyPanel(panel as DemoPanelPlacement);
    if (sanitized) byId.set(sanitized.id, sanitized);
  }

  for (const id of ALL_PANEL_IDS) {
    if (!byId.has(id)) {
      const fallback = DEFAULT_DEMO_LAYOUT.panels.find((panel) => panel.id === id);
      if (fallback) byId.set(id, normalizePanelPlacement({ ...fallback }));
    }
  }

  return repairRightColumnOverlap({
    version: 16,
    panels: ALL_PANEL_IDS.map((id) => byId.get(id)!),
    holderBoardTabs: normalizeHolderBoardTabs(config.holderBoardTabs),
  });
}

/** Prevent holder board from bleeding into the right trade/bubble column. */
function repairRightColumnOverlap(config: DemoLayoutConfig): DemoLayoutConfig {
  const bubbleVisible = !config.panels.find((p) => p.id === "bubbleMap")?.hidden;
  const tradeVisible = !config.panels.find((p) => p.id === "trade")?.hidden;
  if (!bubbleVisible && !tradeVisible) return config;

  const panels = config.panels.map((panel) => {
    if (panel.id !== "holderBoard" || panel.hidden) return panel;
    const rightEdge = panel.col + panel.colSpan - 1;
    if (rightEdge < RIGHT_COLUMN_START) return panel;
    return {
      ...panel,
      colSpan: Math.min(panel.colSpan, RIGHT_COLUMN_START - panel.col),
    };
  });

  return { ...config, panels };
}

function migrateLegacyLayout(legacy: LegacyLayoutConfig): DemoLayoutConfig {
  if (legacy.panels?.length) {
    return normalizeLayout({
      version: 16,
      panels: legacy.panels as DemoPanelPlacement[],
      holderBoardTabs: legacy.holderBoardTabs ?? DEFAULT_HOLDER_BOARD_TABS,
    });
  }
  const hidden = new Set(legacy.hidden ?? []);
  const panels = DEFAULT_DEMO_LAYOUT.panels.map((panel) => ({
    ...panel,
    hidden: hidden.has(panel.id),
  }));
  return normalizeLayout({
    version: 16,
    panels,
    holderBoardTabs: legacy.holderBoardTabs ?? DEFAULT_HOLDER_BOARD_TABS,
  });
}

export function loadDemoLayout(): DemoLayoutConfig {
  if (typeof window === "undefined") return DEFAULT_DEMO_LAYOUT;
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ??
      localStorage.getItem("groundcover-demo-layout-v15") ??
      localStorage.getItem("groundcover-demo-layout-v14") ??
      localStorage.getItem("groundcover-demo-layout-v13") ??
      localStorage.getItem("groundcover-demo-layout-v12") ??
      localStorage.getItem("groundcover-demo-layout-v11") ??
      localStorage.getItem("groundcover-demo-layout-v10") ??
      localStorage.getItem("groundcover-demo-layout-v9") ??
      localStorage.getItem("groundcover-demo-layout-v8") ??
      localStorage.getItem("groundcover-demo-layout-v3") ??
      localStorage.getItem("groundcover-demo-layout");
    if (!raw) return DEFAULT_DEMO_LAYOUT;
    const parsed = JSON.parse(raw) as DemoLayoutConfig | LegacyLayoutConfig;
    if ("panels" in parsed && parsed.panels?.length) {
      if ("version" in parsed && parsed.version === 16) {
        return normalizeLayout({
          version: 16,
          panels: parsed.panels as DemoPanelPlacement[],
          holderBoardTabs: parsed.holderBoardTabs ?? DEFAULT_HOLDER_BOARD_TABS,
        });
      }
      if ("version" in parsed && parsed.version === 15) {
        return normalizeLayout({
          version: 16,
          panels: parsed.panels as DemoPanelPlacement[],
          holderBoardTabs: parsed.holderBoardTabs ?? DEFAULT_HOLDER_BOARD_TABS,
        });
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
    ...config,
    panels: config.panels.map((panel) =>
      panel.id === id ? normalizePanelPlacement({ ...panel, ...patch }) : panel,
    ),
  });
}

export function getHolderBoardTabs(config: DemoLayoutConfig): HolderBoardTabConfig[] {
  return normalizeHolderBoardTabs(config.holderBoardTabs);
}

export function visibleHolderBoardTabs(config: DemoLayoutConfig): HolderBoardTabConfig[] {
  return getHolderBoardTabs(config).filter((tab) => !tab.hidden);
}

export function hiddenHolderBoardTabs(config: DemoLayoutConfig): HolderBoardTabConfig[] {
  return getHolderBoardTabs(config).filter((tab) => tab.hidden);
}

export function reorderHolderBoardTabs(
  config: DemoLayoutConfig,
  fromId: HolderBoardTabId,
  toId: HolderBoardTabId,
): DemoLayoutConfig {
  const tabs = getHolderBoardTabs(config);
  const fromIndex = tabs.findIndex((tab) => tab.id === fromId);
  const toIndex = tabs.findIndex((tab) => tab.id === toId);
  if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return config;
  const next = [...tabs];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return normalizeLayout({ ...config, holderBoardTabs: next });
}

export function hideHolderBoardTab(
  config: DemoLayoutConfig,
  id: HolderBoardTabId,
): DemoLayoutConfig {
  const visible = visibleHolderBoardTabs(config);
  if (visible.length <= 1) return config;
  return normalizeLayout({
    ...config,
    holderBoardTabs: getHolderBoardTabs(config).map((tab) =>
      tab.id === id ? { ...tab, hidden: true } : tab,
    ),
  });
}

export function showHolderBoardTab(
  config: DemoLayoutConfig,
  id: HolderBoardTabId,
): DemoLayoutConfig {
  return normalizeLayout({
    ...config,
    holderBoardTabs: getHolderBoardTabs(config).map((tab) =>
      tab.id === id ? { ...tab, hidden: false } : tab,
    ),
  });
}

export function setHolderBoardTabs(
  config: DemoLayoutConfig,
  tabs: HolderBoardTabConfig[],
): DemoLayoutConfig {
  return normalizeLayout({ ...config, holderBoardTabs: tabs });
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

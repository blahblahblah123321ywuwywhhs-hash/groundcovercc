"use client";

import { LayoutGrid, RotateCcw, X } from "lucide-react";
import {
  DEFAULT_DEMO_LAYOUT,
  DEMO_PANEL_LABELS,
  HOLDER_BOARD_TAB_LABELS,
  PINNED_DEMO_PANELS,
  hiddenHolderBoardTabs,
  hideHolderBoardTab,
  hidePanel,
  showHolderBoardTab,
  showPanel,
  visibleHolderBoardTabs,
  type DemoLayoutConfig,
  type DemoPanelId,
} from "@/lib/demo/layout-config";
import { cn } from "@/lib/utils";

interface DemoLayoutToolbarProps {
  layout: DemoLayoutConfig;
  editMode: boolean;
  onEditModeChange: (editMode: boolean) => void;
  onChange: (layout: DemoLayoutConfig) => void;
  onPaletteDragStart?: (id: DemoPanelId) => void;
  floating?: boolean;
  compact?: boolean;
  embedded?: boolean;
  /** Strip styling for unified bottom footer bar. */
  footerStrip?: boolean;
}

export function DemoLayoutToolbar({
  layout,
  editMode,
  onEditModeChange,
  onChange,
  onPaletteDragStart,
  floating = false,
  compact = false,
  embedded = false,
  footerStrip = false,
}: DemoLayoutToolbarProps) {
  const hidden = layout.panels.filter(
    (panel) => panel.hidden && !PINNED_DEMO_PANELS.includes(panel.id),
  );

  return (
    <div
      className={cn(
        footerStrip
          ? "px-2 py-1"
          : "border-purple-900/25 bg-[#0a0a0f]",
        !footerStrip &&
          (embedded
            ? compact
              ? "relative z-10 shrink-0 border-t px-2 py-1"
              : "relative z-10 shrink-0 border-t px-2 py-1.5"
            : "rounded-lg border p-2 shadow-lg shadow-black/40"),
        floating && !embedded && !footerStrip && "ml-auto",
      )}
    >
      <div
        className={cn(
          "flex items-center gap-2",
          footerStrip ? "justify-start" : "justify-between gap-3",
          compact && !footerStrip && "gap-2",
        )}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <LayoutGrid className={cn("shrink-0 text-violet-300", compact ? "h-3 w-3" : "h-3.5 w-3.5")} />
          <div className="min-w-0">
            <p className={cn("font-medium text-zinc-200", compact ? "text-[10px]" : "text-[11px]")}>Workspace</p>
            {!compact && !footerStrip && (
            <p className="truncate text-[9px] text-zinc-500">
              {editMode
                ? "Drag panel headers · drag board tabs · stretch grips"
                : "Drag and drop to optimize workflow"}
            </p>
            )}
          </div>
          {footerStrip && (
            <div className="ml-1 flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => onChange(DEFAULT_DEMO_LAYOUT)}
                className="inline-flex items-center gap-1 rounded-md border border-purple-900/40 bg-zinc-900/50 px-2 py-0.5 text-[10px] font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-zinc-100"
              >
                <RotateCcw className="h-2.5 w-2.5" />
                Reset
              </button>
              <button
                type="button"
                onClick={() => onEditModeChange(!editMode)}
                className={cn(
                  "rounded-md px-2 py-0.5 text-[10px] font-semibold transition",
                  editMode
                    ? "bg-violet-500 text-black hover:bg-violet-400"
                    : "border border-violet-500/40 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25",
                )}
              >
                {editMode ? "Done" : "Customize"}
              </button>
            </div>
          )}
        </div>
        {!footerStrip && (
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChange(DEFAULT_DEMO_LAYOUT)}
            className={cn(
              "inline-flex items-center gap-1 rounded-md border border-purple-900/40 bg-zinc-900/50 font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-zinc-100",
              compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]",
            )}
          >
            <RotateCcw className={cn(compact ? "h-2.5 w-2.5" : "h-3 w-3")} />
            Reset
          </button>
          <button
            type="button"
            onClick={() => onEditModeChange(!editMode)}
            className={cn(
              "rounded-md font-semibold transition",
              compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]",
              editMode
                ? "bg-violet-500 text-black hover:bg-violet-400"
                : "border border-violet-500/40 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25",
            )}
          >
            {editMode ? "Done" : "Customize"}
          </button>
        </div>
        )}
      </div>

      {editMode && (
        <div className="mt-2 space-y-1.5 border-t border-purple-900/20 pt-2">
          {hidden.length > 0 && (
            <div>
              <p className="mb-1 text-[10px] text-zinc-500">Hidden panels — click or drag to restore</p>
              <div className="flex flex-wrap gap-1">
                {hidden.map((panel) => (
                  <button
                    key={panel.id}
                    type="button"
                    onClick={() => onChange(showPanel(layout, panel.id))}
                    onPointerDown={(event) => {
                      event.preventDefault();
                      onPaletteDragStart?.(panel.id);
                    }}
                    className="cursor-grab rounded-md border border-dashed border-violet-500/40 bg-violet-500/10 px-2 py-1 text-[10px] font-medium text-violet-200 hover:bg-violet-500/20 active:cursor-grabbing"
                  >
                    + {DEMO_PANEL_LABELS[panel.id]}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div>
            <p className="mb-1 text-[10px] text-zinc-500">Visible panels — click to hide</p>
            <div className="flex flex-wrap gap-1">
              {layout.panels
                .filter((panel) => !panel.hidden && !PINNED_DEMO_PANELS.includes(panel.id))
                .map((panel) => (
                  <button
                    key={panel.id}
                    type="button"
                    onClick={() => onChange(hidePanel(layout, panel.id))}
                    className="inline-flex items-center gap-1 rounded-md border border-purple-900/40 bg-zinc-900/40 px-2 py-1 text-[10px] text-zinc-300 hover:text-zinc-100"
                  >
                    <X className="h-3 w-3" />
                    {DEMO_PANEL_LABELS[panel.id]}
                  </button>
                ))}
            </div>
          </div>

          <div>
            <p className="mb-1 text-[10px] text-zinc-500">Board tabs — drag in table header or click to hide</p>
            <div className="flex flex-wrap gap-1">
              {visibleHolderBoardTabs(layout).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChange(hideHolderBoardTab(layout, tab.id))}
                  className="inline-flex items-center gap-1 rounded-md border border-purple-900/40 bg-zinc-900/40 px-2 py-1 text-[10px] text-zinc-300 hover:text-zinc-100"
                >
                  <X className="h-3 w-3" />
                  {HOLDER_BOARD_TAB_LABELS[tab.id]}
                </button>
              ))}
            </div>
            {hiddenHolderBoardTabs(layout).length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1">
                {hiddenHolderBoardTabs(layout).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onChange(showHolderBoardTab(layout, tab.id))}
                    className="rounded-md border border-dashed border-violet-500/40 bg-violet-500/10 px-2 py-1 text-[10px] font-medium text-violet-200 hover:bg-violet-500/20"
                  >
                    + {HOLDER_BOARD_TAB_LABELS[tab.id]}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

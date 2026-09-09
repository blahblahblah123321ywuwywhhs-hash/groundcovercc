"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { GripHorizontal, GripVertical, Maximize2, X } from "lucide-react";
import {
  DEMO_PANEL_LABELS,
  GRID_COLS,
  GRID_ROW_PX,
  PANEL_MIN_SIZE,
  PINNED_DEMO_PANELS,
  gridRowCount,
  hiddenPanels,
  hidePanel,
  showPanel,
  updatePanelPlacement,
  visiblePanels,
  type DemoLayoutConfig,
  type DemoPanelId,
  type DemoPanelPlacement,
} from "@/lib/demo/layout-config";
import { cn } from "@/lib/utils";

interface DemoDraggableTerminalProps {
  layout: DemoLayoutConfig;
  editMode: boolean;
  onLayoutChange: (layout: DemoLayoutConfig) => void;
  renderPanel: (id: DemoPanelId) => ReactNode;
}

type DragMode =
  | { kind: "move"; id: DemoPanelId }
  | { kind: "resize"; id: DemoPanelId }
  | { kind: "resize-v"; id: DemoPanelId };

const PANEL_FIT_CONTENT: DemoPanelId[] = ["bubbleMap"];

/** Panels whose top row must stay interactive while customizing (tab bar, etc.). */
const PANEL_MOVE_HANDLE_BOTTOM: DemoPanelId[] = ["holderBoard"];

const PANEL_SCROLL: Partial<Record<DemoPanelId, boolean>> = {
  chart: false,
  holderBoard: false,
  trade: false,
  rightRail: false,
  bubbleMap: false,
};

export function DemoDraggableTerminal({
  layout,
  editMode,
  onLayoutChange,
  renderPanel,
}: DemoDraggableTerminalProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [dragMode, setDragMode] = useState<DragMode | null>(null);
  const [preview, setPreview] = useState<DemoPanelPlacement | null>(null);

  const visible = visiblePanels(layout);
  const hidden = hiddenPanels(layout);
  const rows = gridRowCount(layout);
  const ghostPlacement = preview;

  const pointerToCell = useCallback(
    (clientX: number, clientY: number) => {
      const grid = gridRef.current;
      if (!grid) return { col: 1, row: 1 };
      const rect = grid.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const colWidth = rect.width / GRID_COLS;
      const rowHeight = Math.max(rect.height / rows, GRID_ROW_PX);
      return {
        col: Math.max(1, Math.min(GRID_COLS, Math.floor(x / colWidth) + 1)),
        row: Math.max(1, Math.min(rows, Math.floor(y / rowHeight) + 1)),
      };
    },
    [rows],
  );

  const applyPlacement = useCallback(
    (id: DemoPanelId, patch: Partial<DemoPanelPlacement>) => {
      onLayoutChange(updatePanelPlacement(layout, id, patch));
    },
    [layout, onLayoutChange],
  );

  const startMove = (id: DemoPanelId, event: React.PointerEvent) => {
    if (!editMode) return;
    event.preventDefault();
    event.stopPropagation();
    const panel = layout.panels.find((entry) => entry.id === id);
    if (!panel) return;
    setDragMode({ kind: "move", id });
    setPreview(panel);
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  };

  const startResize = (id: DemoPanelId, event: React.PointerEvent) => {
    if (!editMode) return;
    event.preventDefault();
    event.stopPropagation();
    const panel = layout.panels.find((entry) => entry.id === id);
    if (!panel) return;
    setDragMode({ kind: "resize", id });
    setPreview(panel);
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  };

  const startResizeVertical = (id: DemoPanelId, event: React.PointerEvent) => {
    if (!editMode) return;
    event.preventDefault();
    event.stopPropagation();
    const panel = layout.panels.find((entry) => entry.id === id);
    if (!panel) return;
    setDragMode({ kind: "resize-v", id });
    setPreview(panel);
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent) => {
    if (!dragMode || !preview) return;
    const cell = pointerToCell(event.clientX, event.clientY);
    const mins = PANEL_MIN_SIZE[dragMode.id];

    if (dragMode.kind === "move") {
      const col = Math.min(cell.col, GRID_COLS - preview.colSpan + 1);
      setPreview({ ...preview, col: Math.max(1, col), row: cell.row });
      return;
    }

    const rowEnd = Math.max(cell.row, preview.row + mins.rowSpan - 1);

    if (dragMode.kind === "resize-v") {
      setPreview({
        ...preview,
        rowSpan: Math.max(mins.rowSpan, rowEnd - preview.row + 1),
      });
      return;
    }

    const colEnd = Math.max(cell.col, preview.col + mins.colSpan - 1);
    setPreview({
      ...preview,
      colSpan: Math.min(GRID_COLS - preview.col + 1, colEnd - preview.col + 1),
      rowSpan: Math.max(mins.rowSpan, rowEnd - preview.row + 1),
    });
  };

  const onPointerUp = (event: React.PointerEvent) => {
    if (!dragMode || !preview) return;
    applyPlacement(dragMode.id, {
      col: preview.col,
      row: preview.row,
      colSpan: preview.colSpan,
      rowSpan: preview.rowSpan,
    });
    setDragMode(null);
    setPreview(null);
    try {
      (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId);
    } catch {
      // ignore
    }
  };

  const displayPanel = (panel: DemoPanelPlacement) => {
    if (dragMode?.id === panel.id && preview) return preview;
    return panel;
  };

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      {editMode && hidden.length > 0 && (
        <div className="mb-1 flex shrink-0 flex-wrap items-center gap-1 px-0.5">
          <span className="text-[10px] text-zinc-500">Restore:</span>
          {hidden.map((panel) => (
            <button
              key={panel.id}
              type="button"
              onClick={() => onLayoutChange(showPanel(layout, panel.id))}
              className="rounded-md border border-dashed border-zinc-600/50 bg-zinc-800/50 px-2 py-0.5 text-[10px] font-medium text-zinc-200 hover:bg-zinc-700/40"
            >
              + {DEMO_PANEL_LABELS[panel.id]}
            </button>
          ))}
        </div>
      )}

      <div
        ref={gridRef}
        className={cn(
          "relative grid min-h-0 flex-1 grid-cols-12 gap-px",
          editMode && "rounded-lg border border-zinc-600/50 bg-zinc-800/30 p-1",
        )}
        style={{
          gridTemplateRows: editMode
            ? `repeat(${rows}, minmax(${GRID_ROW_PX}px, 1fr))`
            : `repeat(${rows}, minmax(0, 1fr))`,
        }}
        onPointerMove={dragMode ? onPointerMove : undefined}
        onPointerUp={dragMode ? onPointerUp : undefined}
        onPointerCancel={dragMode ? onPointerUp : undefined}
      >
        {editMode && (
          <div
            className="pointer-events-none absolute inset-0 grid grid-cols-12 gap-px p-1"
            style={{
              gridTemplateRows: `repeat(${rows}, minmax(${GRID_ROW_PX}px, 1fr))`,
            }}
            aria-hidden
          >
            {Array.from({ length: rows * GRID_COLS }).map((_, index) => (
              <div
                key={`grid-cell-${index}`}
                className="rounded-sm border border-dashed border-zinc-800/40"
              />
            ))}
          </div>
        )}

        {editMode && ghostPlacement && (
          <div
            className="pointer-events-none z-50 rounded-md border-2 border-sky-400/80 bg-sky-500/25 shadow-[0_0_28px_rgba(56,189,248,0.35)] backdrop-blur-[1px]"
            style={{
              gridColumn: `${ghostPlacement.col} / span ${ghostPlacement.colSpan}`,
              gridRow: `${ghostPlacement.row} / span ${ghostPlacement.rowSpan}`,
            }}
          >
            <span className="absolute top-1 left-2 text-[10px] font-semibold text-sky-100">
              {DEMO_PANEL_LABELS[ghostPlacement.id]}
            </span>
          </div>
        )}

        {visible.map((panel) => {
          const placement = displayPanel(panel);
          const dragging = dragMode?.id === panel.id;
          const scrollable = PANEL_SCROLL[panel.id] ?? true;
          const fitContent = PANEL_FIT_CONTENT.includes(panel.id);

          return (
            <div
              key={panel.id}
              className={cn(
                "relative min-h-0 min-w-0",
                scrollable ? "overflow-auto" : "overflow-hidden",
                fitContent && !editMode && "flex flex-col justify-start",
                editMode && "rounded-md ring-1 ring-zinc-700/50",
                dragging && "z-20 opacity-50 ring-2 ring-zinc-400",
                !editMode && "z-0",
              )}
              style={{
                gridColumn: `${placement.col} / span ${placement.colSpan}`,
                gridRow: `${placement.row} / span ${placement.rowSpan}`,
              }}
            >
              {editMode && (
                <>
                  <div
                    className={cn(
                      "absolute z-20 flex max-w-[calc(100%-2rem)] cursor-grab items-center gap-1 rounded-md border border-zinc-600/50 bg-[#181818]/95 px-2 py-0.5 shadow-md active:cursor-grabbing",
                      PANEL_MOVE_HANDLE_BOTTOM.includes(panel.id)
                        ? "bottom-7 left-2"
                        : "left-2 top-2",
                    )}
                    onPointerDown={(event) => startMove(panel.id, event)}
                  >
                    <span className="inline-flex min-w-0 items-center gap-1 text-[10px] font-medium text-zinc-200">
                      <GripHorizontal className="h-3 w-3 shrink-0" />
                      <span className="truncate">{DEMO_PANEL_LABELS[panel.id]}</span>
                    </span>
                    <span className="shrink-0 text-[9px] text-zinc-500">
                      {placement.colSpan}×{placement.rowSpan}
                    </span>
                    {!PINNED_DEMO_PANELS.includes(panel.id) && (
                      <button
                        type="button"
                        aria-label={`Hide ${DEMO_PANEL_LABELS[panel.id]}`}
                        className="ml-0.5 shrink-0 rounded p-0.5 text-zinc-400 transition hover:bg-rose-500/20 hover:text-rose-300"
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={(event) => {
                          event.stopPropagation();
                          onLayoutChange(hidePanel(layout, panel.id));
                        }}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label={`Stretch ${DEMO_PANEL_LABELS[panel.id]} vertically`}
                    className="absolute bottom-0 left-1/2 z-30 flex h-2 w-12 -translate-x-1/2 cursor-ns-resize items-center justify-center rounded-t-md border border-zinc-600/50 bg-zinc-700/40 text-zinc-200"
                    onPointerDown={(event) => startResizeVertical(panel.id, event)}
                  >
                    <GripVertical className="h-2.5 w-2.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Resize ${DEMO_PANEL_LABELS[panel.id]}`}
                    className="absolute right-0 bottom-0 z-30 flex h-4 w-4 cursor-se-resize items-center justify-center rounded-tl-md border border-zinc-600/50 bg-zinc-700/40 text-zinc-200"
                    onPointerDown={(event) => startResize(panel.id, event)}
                  >
                    <Maximize2 className="h-2.5 w-2.5 rotate-90" />
                  </button>
                </>
              )}

              <div className={cn(fitContent ? "h-fit w-full shrink-0" : "h-full min-h-0")}>
                {renderPanel(panel.id)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

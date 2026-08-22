"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { GripHorizontal, Maximize2 } from "lucide-react";
import {
  DEMO_PANEL_LABELS,
  GRID_COLS,
  PANEL_MIN_SIZE,
  gridRowCount,
  showPanel,
  updatePanelPlacement,
  type DemoLayoutConfig,
  type DemoPanelId,
  type DemoPanelPlacement,
} from "@/lib/demo/layout-config";
import { cn } from "@/lib/utils";

const ROW_PX = 28;

interface DemoDraggableTerminalProps {
  layout: DemoLayoutConfig;
  editMode: boolean;
  paletteDragId?: DemoPanelId | null;
  onLayoutChange: (layout: DemoLayoutConfig) => void;
  onPaletteDrop?: () => void;
  renderPanel: (id: DemoPanelId) => ReactNode;
}

type DragMode = { kind: "move"; id: DemoPanelId } | { kind: "resize"; id: DemoPanelId };

export function DemoDraggableTerminal({
  layout,
  editMode,
  paletteDragId = null,
  onLayoutChange,
  onPaletteDrop,
  renderPanel,
}: DemoDraggableTerminalProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [dragMode, setDragMode] = useState<DragMode | null>(null);
  const [preview, setPreview] = useState<DemoPanelPlacement | null>(null);

  const visible = layout.panels.filter((panel) => !panel.hidden);
  const rows = gridRowCount(layout);

  useEffect(() => {
    if (!paletteDragId) return;
    const onUp = (event: PointerEvent) => {
      if (!gridRef.current?.contains(event.target as Node)) {
        onPaletteDrop?.();
      }
    };
    window.addEventListener("pointerup", onUp);
    return () => window.removeEventListener("pointerup", onUp);
  }, [paletteDragId, onPaletteDrop]);

  const pointerToCell = useCallback((clientX: number, clientY: number) => {
    const grid = gridRef.current;
    if (!grid) return { col: 1, row: 1 };
    const rect = grid.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const colWidth = rect.width / GRID_COLS;
    return {
      col: Math.max(1, Math.min(GRID_COLS, Math.floor(x / colWidth) + 1)),
      row: Math.max(1, Math.floor(y / ROW_PX) + 1),
    };
  }, []);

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

  const onPointerMove = (event: React.PointerEvent) => {
    if (!dragMode || !preview) return;
    const cell = pointerToCell(event.clientX, event.clientY);
    const mins = PANEL_MIN_SIZE[dragMode.id];

    if (dragMode.kind === "move") {
      const col = Math.min(cell.col, GRID_COLS - preview.colSpan + 1);
      setPreview({ ...preview, col: Math.max(1, col), row: cell.row });
      return;
    }

    const colEnd = Math.max(cell.col, preview.col + mins.colSpan - 1);
    const rowEnd = Math.max(cell.row, preview.row + mins.rowSpan - 1);
    setPreview({
      ...preview,
      colSpan: Math.min(GRID_COLS - preview.col + 1, colEnd - preview.col + 1),
      rowSpan: Math.max(mins.rowSpan, rowEnd - preview.row + 1),
    });
  };

  const onPointerUp = (event: React.PointerEvent) => {
    if (paletteDragId && editMode) {
      const cell = pointerToCell(event.clientX, event.clientY);
      const mins = PANEL_MIN_SIZE[paletteDragId];
      const col = Math.min(cell.col, GRID_COLS - mins.colSpan + 1);
      onLayoutChange(
        showPanel(layout, paletteDragId, {
          col: Math.max(1, col),
          row: cell.row,
          colSpan: mins.colSpan,
          rowSpan: mins.rowSpan,
        }),
      );
      onPaletteDrop?.();
      return;
    }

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
    <div className="relative">
      {editMode && paletteDragId && (
        <p className="mb-1 text-[10px] text-violet-300">
          Drop <strong>{DEMO_PANEL_LABELS[paletteDragId]}</strong> on the grid…
        </p>
      )}
      <div
        ref={gridRef}
        className={cn(
          "relative grid grid-cols-12 gap-1",
          editMode && "rounded-lg border border-violet-500/30 bg-violet-500/[0.03] p-1",
        )}
        style={{
          gridAutoRows: `${ROW_PX}px`,
          minHeight: rows * ROW_PX,
        }}
        onPointerMove={
          dragMode || paletteDragId ? onPointerMove : undefined
        }
        onPointerUp={dragMode || paletteDragId ? onPointerUp : undefined}
        onPointerCancel={dragMode || paletteDragId ? onPointerUp : undefined}
      >
        {editMode && (
          <div
            className="pointer-events-none absolute inset-0 grid grid-cols-12 gap-1 p-1"
            style={{ gridTemplateRows: `repeat(${rows}, ${ROW_PX}px)` }}
            aria-hidden
          >
            {Array.from({ length: rows * GRID_COLS }).map((_, index) => (
              <div
                key={`grid-cell-${index}`}
                className="rounded-sm border border-dashed border-purple-900/25"
              />
            ))}
          </div>
        )}

        {visible.map((panel) => {
        const placement = displayPanel(panel);
        const dragging = dragMode?.id === panel.id;

        return (
          <div
            key={panel.id}
            className={cn(
              "relative min-h-0 min-w-0 overflow-hidden",
              editMode && "rounded-md ring-1 ring-purple-900/40",
              dragging && "z-20 opacity-90 ring-2 ring-violet-400",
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
                  className="absolute inset-x-0 top-0 z-30 flex cursor-grab items-center justify-between gap-2 border-b border-violet-500/30 bg-[#0f0f14]/95 px-2 py-0.5 active:cursor-grabbing"
                  onPointerDown={(event) => startMove(panel.id, event)}
                >
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-violet-200">
                    <GripHorizontal className="h-3 w-3" />
                    {DEMO_PANEL_LABELS[panel.id]}
                  </span>
                  <span className="text-[9px] text-zinc-500">
                    {placement.colSpan}×{placement.rowSpan}
                  </span>
                </div>
                <button
                  type="button"
                  aria-label={`Resize ${DEMO_PANEL_LABELS[panel.id]}`}
                  className="absolute right-0 bottom-0 z-30 flex h-4 w-4 cursor-se-resize items-center justify-center rounded-tl-md border border-violet-500/40 bg-violet-500/20 text-violet-200"
                  onPointerDown={(event) => startResize(panel.id, event)}
                >
                  <Maximize2 className="h-2.5 w-2.5 rotate-90" />
                </button>
              </>
            )}

            <div className={cn("h-full min-h-0 overflow-auto", editMode && "pt-6")}>
              {renderPanel(panel.id)}
            </div>
          </div>
        );
      })}
      </div>
    </div>
  );
}

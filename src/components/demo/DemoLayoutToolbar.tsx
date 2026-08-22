"use client";

import { LayoutGrid, RotateCcw, X } from "lucide-react";
import {
  DEFAULT_DEMO_LAYOUT,
  DEMO_PANEL_LABELS,
  hidePanel,
  showPanel,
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
}

export function DemoLayoutToolbar({
  layout,
  editMode,
  onEditModeChange,
  onChange,
  onPaletteDragStart,
}: DemoLayoutToolbarProps) {
  const hidden = layout.panels.filter((panel) => panel.hidden);

  return (
    <div className="rounded-lg border border-purple-900/25 bg-[#0a0a0f] p-2">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-200">
          <LayoutGrid className="h-3.5 w-3.5 text-violet-300" />
          Workspace
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChange(DEFAULT_DEMO_LAYOUT)}
            className="inline-flex items-center gap-1 rounded-md border border-purple-900/30 px-1.5 py-0.5 text-[10px] text-zinc-500 hover:text-zinc-300"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
          <button
            type="button"
            onClick={() => onEditModeChange(!editMode)}
            className={cn(
              "rounded-md px-2 py-0.5 text-[10px] font-medium transition",
              editMode
                ? "bg-violet-500 text-black"
                : "border border-purple-900/30 text-zinc-400 hover:text-zinc-200",
            )}
          >
            {editMode ? "Done" : "Customize"}
          </button>
        </div>
      </div>

      {editMode ? (
        <>
          <p className="mb-2 text-[10px] leading-relaxed text-violet-200/90">
            Drag panel headers to move. Grab the corner grip to resize. Mix panels however you like.
          </p>
          {hidden.length > 0 && (
            <div className="mb-1">
              <p className="mb-1 text-[10px] text-zinc-500">Hidden panels — drag onto grid or click to restore</p>
              <div className="flex flex-wrap gap-1">
                {hidden.map((panel) => (
                  <button
                    key={panel.id}
                    type="button"
                    onClick={() => onChange(showPanel(layout, panel.id))}
                    onPointerDown={(event) => {
                      if (!editMode) return;
                      event.preventDefault();
                      onPaletteDragStart?.(panel.id);
                    }}
                    className="cursor-grab rounded-md border border-dashed border-purple-900/40 bg-zinc-900/40 px-2 py-1 text-[10px] text-zinc-300 hover:border-violet-500/40 hover:text-violet-200 active:cursor-grabbing"
                  >
                    + {DEMO_PANEL_LABELS[panel.id]}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-1">
            {layout.panels
              .filter((panel) => !panel.hidden)
              .map((panel) => (
                <button
                  key={panel.id}
                  type="button"
                  onClick={() => onChange(hidePanel(layout, panel.id))}
                  className="inline-flex items-center gap-1 rounded-md border border-purple-900/30 bg-zinc-900/30 px-1.5 py-0.5 text-[10px] text-zinc-400 hover:text-zinc-200"
                >
                  <X className="h-2.5 w-2.5" />
                  {DEMO_PANEL_LABELS[panel.id]}
                </button>
              ))}
          </div>
        </>
      ) : (
        <p className="text-[10px] text-zinc-500">
          Hit Customize to drag and resize panels like an After Effects workspace.
        </p>
      )}
    </div>
  );
}

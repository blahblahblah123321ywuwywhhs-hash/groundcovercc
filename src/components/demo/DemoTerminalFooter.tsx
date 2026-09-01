"use client";

import { DemoLayoutToolbar } from "@/components/demo/DemoLayoutToolbar";
import type { DemoLayoutConfig, DemoPanelId } from "@/lib/demo/layout-config";

interface DemoTerminalFooterProps {
  layout: DemoLayoutConfig;
  editMode: boolean;
  onEditModeChange: (editMode: boolean) => void;
  onChange: (layout: DemoLayoutConfig) => void;
  onPaletteDragStart?: (id: DemoPanelId) => void;
}

export function DemoTerminalFooter({
  layout,
  editMode,
  onEditModeChange,
  onChange,
  onPaletteDragStart,
}: DemoTerminalFooterProps) {
  return (
    <div className="shrink-0 overflow-hidden rounded-lg border border-purple-900/25 bg-[#0a0a0f]">
      <DemoLayoutToolbar
        layout={layout}
        editMode={editMode}
        onEditModeChange={onEditModeChange}
        onChange={onChange}
        onPaletteDragStart={onPaletteDragStart}
        embedded
        compact
        footerStrip
      />
    </div>
  );
}

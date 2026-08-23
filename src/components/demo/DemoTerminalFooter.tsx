"use client";

import { DemoLayoutToolbar } from "@/components/demo/DemoLayoutToolbar";
import { DemoSocialLogos } from "@/components/demo/DemoSocialLogos";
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
      <div className="flex items-stretch">
        <div className="shrink-0">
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

        <div className="my-1.5 w-px shrink-0 bg-purple-900/40" aria-hidden />

        <div
          className="flex min-w-0 flex-1 select-none items-center justify-end gap-2 px-2"
          aria-label="Site links and legal"
        >
          <DemoSocialLogos inline />
        </div>
      </div>
    </div>
  );
}

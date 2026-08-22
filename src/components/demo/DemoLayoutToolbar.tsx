"use client";

import { LayoutGrid, RotateCcw } from "lucide-react";
import {
  DEFAULT_DEMO_LAYOUT,
  DEMO_PANEL_LABELS,
  type DemoLayoutConfig,
  type DemoPanelId,
} from "@/lib/demo/layout-config";
import { cn } from "@/lib/utils";

interface DemoLayoutToolbarProps {
  layout: DemoLayoutConfig;
  onChange: (layout: DemoLayoutConfig) => void;
}

export function DemoLayoutToolbar({ layout, onChange }: DemoLayoutToolbarProps) {
  const toggle = (id: DemoPanelId) => {
    const hidden = layout.hidden.includes(id)
      ? layout.hidden.filter((panel) => panel !== id)
      : [...layout.hidden, id];
    onChange({ ...layout, hidden });
  };

  const move = (id: DemoPanelId, direction: -1 | 1) => {
    const order = [...layout.order];
    const index = order.indexOf(id);
    const next = index + direction;
    if (index < 0 || next < 0 || next >= order.length) return;
    [order[index], order[next]] = [order[next], order[index]];
    onChange({ ...layout, order });
  };

  return (
    <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-medium text-zinc-200">
          <LayoutGrid className="h-4 w-4 text-violet-300" />
          Layout
        </div>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_DEMO_LAYOUT)}
          className="inline-flex items-center gap-1 text-[10px] text-zinc-500 hover:text-zinc-300"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>
      <p className="mb-3 text-[11px] text-zinc-500">
        Show, hide, and reorder terminal panels. Saved in your browser.
      </p>
      <ul className="space-y-1.5">
        {layout.order.map((id) => {
          const visible = !layout.hidden.includes(id);
          return (
            <li
              key={id}
              className="flex items-center justify-between gap-2 rounded-lg border border-purple-900/20 bg-zinc-900/30 px-2 py-1.5"
            >
              <label className="flex min-w-0 flex-1 items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={() => toggle(id)}
                  className="rounded border-purple-900/40"
                />
                {DEMO_PANEL_LABELS[id]}
              </label>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => move(id, -1)}
                  className="rounded border border-purple-900/30 px-1.5 text-[10px] text-zinc-500 hover:text-zinc-300"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => move(id, 1)}
                  className="rounded border border-purple-900/30 px-1.5 text-[10px] text-zinc-500 hover:text-zinc-300"
                >
                  ↓
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

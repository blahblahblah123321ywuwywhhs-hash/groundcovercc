"use client";

import { useEffect, useRef, useState } from "react";
import { Settings } from "lucide-react";
import { MetricCheckbox } from "@/components/settings/MetricCheckbox";
import { useSettings } from "@/lib/settings/context";
import {
  ADVANCED_METRIC_OPTIONS,
  SIMPLIFIED_METRIC_OPTIONS,
} from "@/lib/settings/types";
import { cn } from "@/lib/utils";

type SettingsTab = "simplified" | "advanced";

export function SettingsMenu() {
  const { enabledMetrics, toggleMetric, enabledCount } = useSettings();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<SettingsTab>("simplified");
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(event: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  const metrics =
    tab === "simplified" ? SIMPLIFIED_METRIC_OPTIONS : ADVANCED_METRIC_OPTIONS;

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "rounded-lg border border-purple-900/30 bg-zinc-900/50 p-2 text-zinc-400 transition hover:border-purple-800/40 hover:text-zinc-200",
          open && "border-violet-500/40 text-violet-300",
        )}
        aria-label="Settings"
      >
        <Settings className="h-4 w-4" />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 flex max-h-[min(28rem,calc(100dvh-6rem))] w-80 flex-col overflow-hidden rounded-xl border border-purple-900/25 bg-[#0a0a0f] shadow-2xl shadow-black/50">
          <div className="shrink-0 border-b border-purple-900/25 px-4 py-3">
            <h3 className="text-sm font-semibold text-zinc-100">Settings</h3>
            <p className="text-xs text-zinc-500">
              Pick which metrics show on token pages
            </p>
          </div>

          <div className="flex shrink-0 border-b border-purple-900/25 p-1">
            {(["simplified", "advanced"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setTab(value)}
                className={cn(
                  "flex-1 rounded-lg py-2 text-xs font-medium capitalize transition",
                  tab === value
                    ? "bg-zinc-800 text-zinc-100"
                    : "text-zinc-500 hover:text-zinc-300",
                )}
              >
                {value}
              </button>
            ))}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            <ul className="space-y-2">
              {metrics.map(({ key, label }) => (
                <li key={key}>
                  <MetricCheckbox
                    label={label}
                    checked={enabledMetrics[key]}
                    onChange={(checked) => toggleMetric(key, checked)}
                  />
                </li>
              ))}
            </ul>
          </div>

          <div className="shrink-0 border-t border-purple-900/25 px-4 py-2.5 text-[10px] text-zinc-600">
            {enabledCount} metric{enabledCount === 1 ? "" : "s"} visible
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import type { BuyOrderPresets } from "@/lib/settings/types";

interface BuyPresetsEditorProps {
  presets: BuyOrderPresets;
  onChange: (presets: BuyOrderPresets) => void;
}

export function BuyPresetsEditor({ presets, onChange }: BuyPresetsEditorProps) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-zinc-600">
        Quick-buy buttons on token pages and demo mode. Tap a preset to fill the amount field.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {presets.map((value, index) => (
          <label
            key={index}
            className="flex items-center justify-between gap-3 rounded-xl border border-purple-900/20 bg-zinc-900/30 px-4 py-3"
          >
            <span className="text-sm text-zinc-300">Preset {index + 1}</span>
            <div className="flex items-center gap-2">
              <input
                value={value}
                onChange={(event) => {
                  const next = [...presets] as BuyOrderPresets;
                  next[index] = event.target.value;
                  onChange(next);
                }}
                inputMode="decimal"
                className="w-24 rounded-lg border border-purple-900/30 bg-zinc-900 px-3 py-1.5 text-right font-mono text-sm text-zinc-100 outline-none focus:border-violet-500/40"
              />
              <span className="text-xs text-zinc-500">SOL</span>
            </div>
          </label>
        ))}
      </div>
    </div>
  );
}

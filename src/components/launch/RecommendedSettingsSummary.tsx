import { Check } from "lucide-react";
import { RECOMMENDED_LAUNCH_INCLUDES, RECOMMENDED_LAUNCH_PRESET } from "@/lib/launch/recommended-settings";

export function RecommendedSettingsSummary() {
  return (
    <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4">
      <h2 className="text-sm font-semibold text-zinc-100">Recommended settings</h2>
      <p className="mt-1 text-xs text-zinc-500">
        Auto-applied when you launch — fans see these on your trust panel.
      </p>
      <ul className="mt-3 space-y-2">
        {RECOMMENDED_LAUNCH_INCLUDES.map((line) => (
          <li key={line} className="flex gap-2 text-xs leading-relaxed text-zinc-400">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-400" />
            {line}
          </li>
        ))}
      </ul>
      <p className="mt-4 rounded-lg border border-purple-900/20 bg-zinc-900/40 px-3 py-2 text-[11px] text-zinc-500">
        Premiere: {RECOMMENDED_LAUNCH_PRESET.premiereDelayHours}h countdown · Liquidity:{" "}
        {RECOMMENDED_LAUNCH_PRESET.liquiditySol} SOL · Partner: off
      </p>
    </div>
  );
}

import type { SupplySplitBreakdown } from "@/lib/launch/supply-split";
import { describeArtistVestingFlow } from "@/lib/launch/supply-split";
import type { RegisteredLaunch } from "@/lib/launch/types";

interface SupplySplitPanelProps {
  breakdown: SupplySplitBreakdown;
  launch: RegisteredLaunch;
}

export function SupplySplitPanel({ breakdown, launch }: SupplySplitPanelProps) {
  return (
    <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-5">
      <h2 className="text-lg font-semibold text-zinc-100">How the 1B supply splits</h2>
      <p className="mt-2 text-sm text-zinc-500">{breakdown.summary}</p>

      <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-zinc-800">
        {breakdown.segments.map((segment) => (
          <div
            key={segment.id}
            title={`${segment.label} · ${segment.percent}%`}
            style={{
              width: `${segment.percent}%`,
              backgroundColor: segment.color,
            }}
          />
        ))}
      </div>

      <ul className="mt-5 space-y-3">
        {breakdown.segments.map((segment) => (
          <li
            key={segment.id}
            className="rounded-lg border border-purple-900/15 bg-zinc-900/30 px-3 py-2.5"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: segment.color }}
                />
                <p className="text-sm font-medium text-zinc-200">{segment.label}</p>
              </div>
              <p className="font-mono text-sm text-zinc-300">
                {segment.percent}% · {segment.tokens.toLocaleString()}
              </p>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">{segment.detail}</p>
          </li>
        ))}
      </ul>

      <p className="mt-4 text-xs leading-relaxed text-zinc-600">{describeArtistVestingFlow(launch)}</p>
    </div>
  );
}

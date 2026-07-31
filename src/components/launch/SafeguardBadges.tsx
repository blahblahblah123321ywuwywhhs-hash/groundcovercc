import { Check, Shield } from "lucide-react";
import { SAFEGUARD_LABELS, type SafeguardKey } from "@/lib/launch/constants";
import type { LaunchSafeguards } from "@/lib/launch/types";
import { cn } from "@/lib/utils";

interface SafeguardBadgesProps {
  safeguards: LaunchSafeguards;
  compact?: boolean;
  className?: string;
}

const order: SafeguardKey[] = [
  "fixedSupply",
  "devAllocation",
  "vesting",
  "minLiquidity",
  "maxWallet",
];

export function SafeguardBadges({
  safeguards,
  compact = false,
  className,
}: SafeguardBadgesProps) {
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {order.map((key) => {
        const enabled = safeguards[key];
        return (
          <span
            key={key}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium",
              enabled
                ? "border-violet-500/30 bg-violet-500/10 text-violet-300"
                : "border-zinc-700 bg-zinc-900/50 text-zinc-500",
            )}
          >
            {enabled ? (
              <Check className="h-3 w-3" />
            ) : (
              <Shield className="h-3 w-3 opacity-50" />
            )}
            {!compact && SAFEGUARD_LABELS[key]}
            {compact && SAFEGUARD_LABELS[key].split(" ")[0]}
          </span>
        );
      })}
    </div>
  );
}

export function SafeguardChecklist({ safeguards }: { safeguards: LaunchSafeguards }) {
  return (
    <div className="space-y-2">
      {order.map((key) => (
        <div
          key={key}
          className={cn(
            "flex items-center justify-between rounded-lg border px-3 py-2 text-sm",
            safeguards[key]
              ? "border-violet-500/20 bg-violet-500/5 text-violet-200"
              : "border-purple-900/30 bg-zinc-900/30 text-zinc-500",
          )}
        >
          <span>{SAFEGUARD_LABELS[key]}</span>
          <span>{safeguards[key] ? "✅ Enabled" : "—"}</span>
        </div>
      ))}
    </div>
  );
}

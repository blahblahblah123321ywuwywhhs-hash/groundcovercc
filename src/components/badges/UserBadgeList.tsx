import { formatBadgeLabel, getBadgeDefinition } from "@/lib/badges/catalog";
import { BADGE_RARITY_STYLES, type UserBadge } from "@/lib/badges/types";
import { cn } from "@/lib/utils";

interface UserBadgeListProps {
  badges: UserBadge[];
  compact?: boolean;
  title?: string;
}

export function UserBadgeList({
  badges,
  compact = false,
  title = "Badges",
}: UserBadgeListProps) {
  if (badges.length === 0) return null;

  const sorted = [...badges].sort((a, b) => a.awardedAt - b.awardedAt);

  return (
    <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-5">
      <h2 className="text-sm font-semibold text-zinc-100">{title}</h2>
      {!compact && (
        <p className="mt-1 text-xs text-zinc-500">
          Serial badges show your OG rank. Platform badges are rare and manually awarded.
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {sorted.map((badge) => {
          const definition = getBadgeDefinition(badge.badgeId);
          if (!definition) return null;
          const style = BADGE_RARITY_STYLES[definition.rarity];
          const label = formatBadgeLabel(definition, badge);

          return (
            <span
              key={`${badge.badgeId}-${badge.serialNumber ?? badge.awardedAt}`}
              title={definition.description}
              className={cn(
                "inline-flex max-w-full flex-col rounded-lg border px-3 py-2 text-left",
                style.border,
                style.bg,
              )}
            >
              <span className={cn("text-xs font-semibold", style.text)}>{label}</span>
              <span className="mt-0.5 text-[10px] uppercase tracking-wide text-zinc-500">
                {definition.rarity}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

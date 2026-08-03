import { Mic2, Shield, UserRound } from "lucide-react";
import { ARTIST_ALLOCATION_MAX_PCT, LAUNCH_PARTNER_ROLE, OWNERSHIP_MODEL } from "@/lib/launch/constants";

export function LaunchOwnershipGuide() {
  return (
    <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-5">
      <h2 className="text-sm font-semibold text-zinc-100">Who owns the coin?</h2>
      <p className="mt-2 text-sm leading-relaxed text-zinc-500">
        {OWNERSHIP_MODEL.summary}
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <GuideCard
          icon={UserRound}
          title="Artist wallet"
          body="The rapper connects their wallet and owns the launch identity. Fans know who they are supporting."
        />
        <GuideCard
          icon={Shield}
          title="Platform rules"
          body="GroundCover enforces fixed 1B supply, capped artist allocation, vesting, and launch buy limits."
        />
        <GuideCard
          icon={Mic2}
          title="No hidden dev"
          body={`We do not keep mint authority. Artist allocation is capped at ${ARTIST_ALLOCATION_MAX_PCT}% and time-locked — not a silent rug lever.`}
        />
      </div>

      <div className="mt-4 rounded-lg border border-purple-900/20 bg-zinc-900/30 p-4">
        <p className="text-sm font-medium text-zinc-200">{LAUNCH_PARTNER_ROLE.title} (optional)</p>
        <p className="mt-1 text-xs leading-relaxed text-zinc-500">
          {LAUNCH_PARTNER_ROLE.summary} If used, their wallet and allocation appear publicly on the
          trust panel — fans always know who they are.
        </p>
      </div>

      <div className="mt-4 rounded-lg border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-xs leading-relaxed text-amber-100/90">
        Recommended for mainstream fans: give the artist ownership, not an anonymous dev wallet.
        Platform operators should approve launches (Rap Dev verification) and require liquidity lock
        before marking a coin fully verified.
      </div>
    </div>
  );
}

function GuideCard({
  icon: Icon,
  title,
  body,
}: {
  icon: typeof Shield;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-lg border border-purple-900/20 bg-zinc-900/30 p-4">
      <Icon className="mb-2 h-4 w-4 text-violet-300" />
      <p className="text-sm font-medium text-zinc-200">{title}</p>
      <p className="mt-1 text-xs leading-relaxed text-zinc-500">{body}</p>
    </div>
  );
}

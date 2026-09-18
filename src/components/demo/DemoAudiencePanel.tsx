"use client";

import { useMemo, useState } from "react";
import {
  AUDIENCE_MIX_COHORT_LABELS,
  AUDIENCE_PERSONAS,
  type AudienceMixCohort,
  type AudienceMixSegment,
  type AudiencePersonaId,
} from "@/lib/audience/personas";
import { cn } from "@/lib/utils";

interface DemoAudiencePanelProps {
  liveTapeMix: AudienceMixSegment[];
  className?: string;
}

const COHORT_OPTIONS: AudienceMixCohort[] = [
  "groundcover_visitors",
  "fomo_memecoin_tape",
  "fomo_traders",
  "fomo_all_users",
];

const PERSONA_BAR_COLORS: Record<AudiencePersonaId, string> = {
  watcher: "bg-zinc-500",
  normie_new_crypto: "bg-sky-500",
  normie_fan: "bg-cyan-400",
  crypto_casual: "bg-violet-500",
  meme_intermediate: "bg-amber-500",
  meme_degen: "bg-rose-500",
};

export function DemoAudiencePanel({ liveTapeMix, className }: DemoAudiencePanelProps) {
  const [cohort, setCohort] = useState<AudienceMixCohort>("groundcover_visitors");
  const [showLive, setShowLive] = useState(true);

  const segments = useMemo(() => {
    if (cohort === "groundcover_visitors" && showLive && liveTapeMix.length > 0) {
      return liveTapeMix;
    }
    return getStaticMix(cohort);
  }, [cohort, liveTapeMix, showLive]);

  return (
    <div
      className={cn(
        "border-t border-zinc-800/40 bg-zinc-950/30 px-2 py-2",
        className,
      )}
    >
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
        <p className="text-[10px] font-medium uppercase tracking-wide text-zinc-500">
          Audience map
        </p>
        {cohort === "groundcover_visitors" && (
          <button
            type="button"
            onClick={() => setShowLive((value) => !value)}
            className="text-[10px] text-sky-400/90 hover:text-sky-300"
          >
            {showLive ? "Live sim tape" : "Target mix"}
          </button>
        )}
      </div>

      <select
        value={cohort}
        onChange={(event) => setCohort(event.target.value as AudienceMixCohort)}
        className="mb-2 w-full rounded-md border border-zinc-800/60 bg-zinc-900/50 px-2 py-1 text-[11px] text-zinc-300"
      >
        {COHORT_OPTIONS.map((id) => (
          <option key={id} value={id}>
            {AUDIENCE_MIX_COHORT_LABELS[id]}
          </option>
        ))}
      </select>

      <div className="space-y-1">
        {segments.map((segment) => (
          <MixRow key={segment.personaId} segment={segment} />
        ))}
      </div>

      <p className="mt-2 text-[9px] leading-snug text-zinc-600">
        Fomo % from public signups / first-crypto figures; memecoin split is inferred. GroundCover
        target = official coin page, not a discovery app.
      </p>
    </div>
  );
}

function getStaticMix(cohort: AudienceMixCohort): AudienceMixSegment[] {
  switch (cohort) {
    case "fomo_all_users":
      return [
        { personaId: "watcher", pct: 71, source: "disclosed" },
        { personaId: "normie_new_crypto", pct: 11, source: "disclosed" },
        { personaId: "crypto_casual", pct: 8, source: "inferred" },
        { personaId: "meme_intermediate", pct: 7, source: "inferred" },
        { personaId: "meme_degen", pct: 3, source: "inferred" },
      ];
    case "fomo_traders":
      return [
        { personaId: "normie_new_crypto", pct: 34, source: "disclosed" },
        { personaId: "crypto_casual", pct: 28, source: "inferred" },
        { personaId: "meme_intermediate", pct: 28, source: "inferred" },
        { personaId: "meme_degen", pct: 10, source: "inferred" },
      ];
    case "fomo_memecoin_tape":
      return [
        { personaId: "normie_new_crypto", pct: 22, source: "inferred" },
        { personaId: "crypto_casual", pct: 25, source: "inferred" },
        { personaId: "meme_intermediate", pct: 38, source: "inferred" },
        { personaId: "meme_degen", pct: 15, source: "inferred" },
      ];
    default:
      return [
        { personaId: "watcher", pct: 86, source: "target" },
        { personaId: "normie_fan", pct: 10, source: "target" },
        { personaId: "crypto_casual", pct: 2.5, source: "target" },
        { personaId: "meme_intermediate", pct: 1.2, source: "target" },
        { personaId: "meme_degen", pct: 0.3, source: "target" },
      ];
  }
}

function MixRow({ segment }: { segment: AudienceMixSegment }) {
  const persona = AUDIENCE_PERSONAS[segment.personaId];
  const bar = PERSONA_BAR_COLORS[segment.personaId];

  return (
    <div className="flex items-center gap-2">
      <span className="w-[72px] shrink-0 truncate text-[10px] text-zinc-400" title={persona.label}>
        {persona.shortLabel}
      </span>
      <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-800/80">
        <div
          className={cn("absolute inset-y-0 left-0 rounded-full", bar)}
          style={{ width: `${Math.min(100, segment.pct)}%` }}
        />
      </div>
      <span className="w-8 shrink-0 text-right font-mono text-[10px] text-zinc-500">
        {segment.pct}%
      </span>
    </div>
  );
}

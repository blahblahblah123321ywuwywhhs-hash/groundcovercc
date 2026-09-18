/**
 * Audience personas — Fomo benchmark (public stats + labeled inference) vs GroundCover target.
 * Used in /demo, pitch docs, and product copy. Not legal or investment advice.
 */

export type AudiencePersonaId =
  | "watcher"
  | "normie_new_crypto"
  | "normie_fan"
  | "crypto_casual"
  | "meme_intermediate"
  | "meme_degen";

export interface AudiencePersona {
  id: AudiencePersonaId;
  label: string;
  shortLabel: string;
  description: string;
  /** Typical stack / behavior hint for UX and demo sim. */
  behaviorHint: string;
}

export const AUDIENCE_PERSONAS: Record<AudiencePersonaId, AudiencePersona> = {
  watcher: {
    id: "watcher",
    label: "Watcher / lurker",
    shortLabel: "Watcher",
    description: "Signed up or clicked the link; follows feed or premiere; may never trade.",
    behaviorHint: "Watch-only — no wallet pressure.",
  },
  normie_new_crypto: {
    id: "normie_new_crypto",
    label: "Normie (first crypto)",
    shortLabel: "New crypto",
    description: "Fiat or Apple Pay onramp; first time holding crypto; copies social signals.",
    behaviorHint: "Tiny tickets; needs practice and plain language.",
  },
  normie_fan: {
    id: "normie_fan",
    label: "Normie fan (creator-first)",
    shortLabel: "Fan",
    description: "Came for the artist; merch-sized stack; not a trench degen.",
    behaviorHint: "GroundCover primary buyer — caps and hoarding lane.",
  },
  crypto_casual: {
    id: "crypto_casual",
    label: "Crypto-casual",
    shortLabel: "Casual",
    description: "Has used Coinbase or a wallet; curious about memecoins on mobile.",
    behaviorHint: "Moderate size; still needs guardrails.",
  },
  meme_intermediate: {
    id: "meme_intermediate",
    label: "Memecoin-intermediate",
    shortLabel: "Intermediate",
    description: "Knows snipers, rugs, and charts; trades sometimes, not full-time.",
    behaviorHint: "Smaller % of users; noticeable % of volume.",
  },
  meme_degen: {
    id: "meme_degen",
    label: "Experienced memecoin trader",
    shortLabel: "Degen / KOL",
    description: "Supply-side: snipers, whales, leaderboard names; drives feed and volume.",
    behaviorHint: "Thin slice of DAU; loud in the tape.",
  },
};

/** Disclosed Fomo figures (company / press — not audited). */
export const FOMO_PUBLIC_BENCHMARK = {
  usersRegistered: 625_000,
  everTradedRatio: 0.29,
  firstTimeCryptoBuyers: 68_000,
  dailyActiveUsersLow: 50_000,
  dailyActiveUsersHigh: 60_000,
  asOfLabel: "mid-2026 press / investor materials",
} as const;

export interface AudienceMixSegment {
  personaId: AudiencePersonaId;
  /** 0–100 share of the cohort (must sum to ~100). */
  pct: number;
  source: "disclosed" | "inferred" | "target";
}

/** Share of **all registered users** (Fomo-shaped funnel). */
export const FOMO_INFERRED_ALL_USERS_MIX: AudienceMixSegment[] = [
  {
    personaId: "watcher",
    pct: 71,
    source: "disclosed",
  },
  {
    personaId: "normie_new_crypto",
    pct: 11,
    source: "disclosed",
  },
  {
    personaId: "crypto_casual",
    pct: 8,
    source: "inferred",
  },
  {
    personaId: "meme_intermediate",
    pct: 7,
    source: "inferred",
  },
  {
    personaId: "meme_degen",
    pct: 3,
    source: "inferred",
  },
];

/** Share of **people who ever traded** on a Fomo-like social app (inferred). */
export const FOMO_INFERRED_TRADER_MIX: AudienceMixSegment[] = [
  { personaId: "normie_new_crypto", pct: 34, source: "disclosed" },
  { personaId: "crypto_casual", pct: 28, source: "inferred" },
  { personaId: "meme_intermediate", pct: 28, source: "inferred" },
  { personaId: "meme_degen", pct: 10, source: "inferred" },
];

/** Share of **memecoin tape clicks** (who actually hits buy on shitcoins — inferred). */
export const FOMO_INFERRED_MEMECOIN_TAPE_MIX: AudienceMixSegment[] = [
  { personaId: "normie_new_crypto", pct: 22, source: "inferred" },
  { personaId: "crypto_casual", pct: 25, source: "inferred" },
  { personaId: "meme_intermediate", pct: 38, source: "inferred" },
  { personaId: "meme_degen", pct: 15, source: "inferred" },
];

/** GroundCover **target** for an official creator coin page (not a global discovery app). */
export const GROUNDCOVER_TARGET_VISITOR_MIX: AudienceMixSegment[] = [
  { personaId: "watcher", pct: 86, source: "target" },
  { personaId: "normie_fan", pct: 10, source: "target" },
  { personaId: "crypto_casual", pct: 2.5, source: "target" },
  { personaId: "meme_intermediate", pct: 1.2, source: "target" },
  { personaId: "meme_degen", pct: 0.3, source: "target" },
];

export type AudienceMixCohort =
  | "fomo_all_users"
  | "fomo_traders"
  | "fomo_memecoin_tape"
  | "groundcover_visitors";

export function getAudienceMix(cohort: AudienceMixCohort): AudienceMixSegment[] {
  switch (cohort) {
    case "fomo_all_users":
      return FOMO_INFERRED_ALL_USERS_MIX;
    case "fomo_traders":
      return FOMO_INFERRED_TRADER_MIX;
    case "fomo_memecoin_tape":
      return FOMO_INFERRED_MEMECOIN_TAPE_MIX;
    case "groundcover_visitors":
      return GROUNDCOVER_TARGET_VISITOR_MIX;
    default:
      return GROUNDCOVER_TARGET_VISITOR_MIX;
  }
}

export const AUDIENCE_MIX_COHORT_LABELS: Record<AudienceMixCohort, string> = {
  fomo_all_users: "Fomo-like app (all signups)",
  fomo_traders: "Fomo-like app (ever traded)",
  fomo_memecoin_tape: "Fomo-like memecoin tape (inferred)",
  groundcover_visitors: "GroundCover official coin page (target)",
};

export function personaFromBotProfile(
  profile: "fan" | "sniper" | "insider" | "whale",
  phase: "snipe" | "fan_wave" | "distribution",
): AudiencePersonaId {
  if (profile === "whale" || profile === "insider") return "meme_degen";
  if (profile === "sniper") return phase === "snipe" ? "meme_degen" : "meme_intermediate";
  if (phase === "fan_wave") return Math.random() > 0.35 ? "normie_fan" : "crypto_casual";
  return Math.random() > 0.5 ? "normie_fan" : "crypto_casual";
}

export function personaFromWalletLabel(label: string): AudiencePersonaId {
  const lower = label.toLowerCase();
  if (lower.includes("you") || lower.includes("practice")) return "normie_fan";
  if (lower.includes("sniper") || lower.includes("bundler") || lower.includes("whale")) {
    return lower.includes("fan") ? "meme_intermediate" : "meme_degen";
  }
  if (lower.includes("fan") || lower.includes("micro") || lower.includes("diamond")) {
    return "normie_fan";
  }
  if (lower.includes("chart") || lower.includes("volume") || lower.includes("kol")) {
    return "meme_intermediate";
  }
  return "crypto_casual";
}

export function countPersonasFromTrades(
  trades: { personaId?: AudiencePersonaId; walletLabel: string }[],
): AudienceMixSegment[] {
  const counts: Partial<Record<AudiencePersonaId, number>> = {};
  for (const trade of trades) {
    const id = trade.personaId ?? personaFromWalletLabel(trade.walletLabel);
    counts[id] = (counts[id] ?? 0) + 1;
  }
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  if (total === 0) {
    return getAudienceMix("groundcover_visitors");
  }
  return (Object.keys(counts) as AudiencePersonaId[])
    .map((personaId) => ({
      personaId,
      pct: Math.round(((counts[personaId] ?? 0) / total) * 1000) / 10,
      source: "inferred" as const,
    }))
    .sort((a, b) => b.pct - a.pct);
}

/** Payload for /api/demo and client hydration. */
export function buildAudienceMapPayload() {
  return {
    benchmark: FOMO_PUBLIC_BENCHMARK,
    mixes: {
      fomo_all_users: FOMO_INFERRED_ALL_USERS_MIX,
      fomo_traders: FOMO_INFERRED_TRADER_MIX,
      fomo_memecoin_tape: FOMO_INFERRED_MEMECOIN_TAPE_MIX,
      groundcover_visitors: GROUNDCOVER_TARGET_VISITOR_MIX,
    },
    cohortLabels: AUDIENCE_MIX_COHORT_LABELS,
    personas: AUDIENCE_PERSONAS,
  };
}

/** Small icon accents — muted when idle, brighter when active. */

export interface IconAccent {
  active: string;
  idle: string;
}

export const NAV_ICON_ACCENTS: Record<string, IconAccent> = {
  "/market": { active: "text-emerald-400", idle: "text-emerald-500/50" },
  "/hoarding": { active: "text-teal-400", idle: "text-teal-500/50" },
  "/feed": { active: "text-sky-400", idle: "text-sky-500/50" },
  "/announcements": { active: "text-rose-400", idle: "text-rose-500/50" },
  "/leaderboard": { active: "text-amber-400", idle: "text-amber-500/50" },
  "/premiere": { active: "text-orange-400", idle: "text-orange-500/50" },
  "/beat-drops": { active: "text-pink-400", idle: "text-pink-500/50" },
  "/demo": { active: "text-cyan-400", idle: "text-cyan-500/50" },
  "/vault": { active: "text-teal-400", idle: "text-teal-500/50" },
  "/watchlist": { active: "text-yellow-400", idle: "text-yellow-500/50" },
  "/following": { active: "text-lime-400", idle: "text-lime-500/50" },
  "/launch": { active: "text-orange-400", idle: "text-orange-500/50" },
  "/admin": { active: "text-rose-400", idle: "text-rose-500/50" },
  "/settings": { active: "text-zinc-300", idle: "text-zinc-500/70" },
};

export interface SectionAccent {
  icon: string;
  badge: string;
}

export const SETTINGS_SECTION_ACCENTS: Record<string, SectionAccent> = {
  account: { icon: "text-sky-400", badge: "bg-sky-500/10 ring-sky-500/20" },
  language: { icon: "text-emerald-400", badge: "bg-emerald-500/10 ring-emerald-500/20" },
  appearance: { icon: "text-amber-400", badge: "bg-amber-500/10 ring-amber-500/20" },
  trading: { icon: "text-emerald-400", badge: "bg-emerald-500/10 ring-emerald-500/20" },
  notifications: { icon: "text-rose-400", badge: "bg-rose-500/10 ring-rose-500/20" },
  sidebar: { icon: "text-sky-400", badge: "bg-sky-500/10 ring-sky-500/20" },
  history: { icon: "text-amber-400", badge: "bg-amber-500/10 ring-amber-500/20" },
  dictionary: { icon: "text-cyan-400", badge: "bg-cyan-500/10 ring-cyan-500/20" },
  data: { icon: "text-teal-400", badge: "bg-teal-500/10 ring-teal-500/20" },
  metrics: { icon: "text-orange-400", badge: "bg-orange-500/10 ring-orange-500/20" },
};

export const QUICK_LINK_ACCENTS: Record<string, string> = {
  appearance: "text-amber-400",
  sidebar: "text-sky-400",
  dictionary: "text-cyan-400",
  history: "text-amber-400",
  "/profile/edit": "text-emerald-400",
  "/privacy": "text-teal-400",
  "/demo": "text-cyan-400",
  "/settings": "text-zinc-400",
};

const DEFAULT_NAV_ACCENT: IconAccent = {
  active: "text-zinc-200",
  idle: "text-zinc-500/70",
};

const DEFAULT_SECTION_ACCENT: SectionAccent = {
  icon: "text-zinc-300",
  badge: "bg-zinc-800/50 ring-zinc-700/30",
};

export function getNavIconAccentClass(href: string, active: boolean): string {
  const accent = NAV_ICON_ACCENTS[href] ?? DEFAULT_NAV_ACCENT;
  return active ? accent.active : accent.idle;
}

export function getSettingsSectionAccent(id: string): SectionAccent {
  return SETTINGS_SECTION_ACCENTS[id] ?? DEFAULT_SECTION_ACCENT;
}

export function getQuickLinkAccentClass(key: string): string {
  return QUICK_LINK_ACCENTS[key] ?? "text-zinc-500/70";
}

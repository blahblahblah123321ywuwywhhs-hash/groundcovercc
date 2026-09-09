import type { NavItem } from "@/lib/navigation";

/** Friendlier sidebar labels for fans (app + mobile web). */
export const FAN_NAV_LABELS: Record<string, string> = {
  "/market": "Discover",
  "/hoarding": "Hoarding",
  "/feed": "What's moving",
  "/announcements": "Artist updates",
  "/leaderboard": "Leaderboard",
  "/premiere": "New drops",
  "/beat-drops": "Beat drops",
  "/demo": "Practice",
  "/vault": "My stack",
  "/watchlist": "Saved",
  "/following": "Following",
  "/history": "My activity",
  "/dictionary": "Learn",
  "/launch": "Launch coin",
};

export function getNavLabel(item: NavItem, useFanLabels: boolean): string {
  if (!useFanLabels) return item.label;
  return FAN_NAV_LABELS[item.href] ?? item.label;
}

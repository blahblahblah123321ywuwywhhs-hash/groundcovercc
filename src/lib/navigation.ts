import {
  BookOpen,
  Coins,
  History,
  Layers,
  Megaphone,
  Music2,
  Newspaper,
  Rocket,
  Shield,
  Sparkles,
  Star,
  Trophy,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  devOnly?: boolean;
  bookmarkFont?: boolean;
  /** Cannot be hidden in settings (e.g. Trade home). */
  pinned?: boolean;
}

export const MAIN_NAV: NavItem[] = [
  { href: "/", label: "Trade", icon: Shield, bookmarkFont: true, pinned: true },
  { href: "/feed", label: "Feed", icon: Newspaper, bookmarkFont: true },
  { href: "/announcements", label: "Announcements", icon: Megaphone, bookmarkFont: true },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy, bookmarkFont: true },
  { href: "/premiere", label: "Premiere", icon: Rocket, bookmarkFont: true },
  { href: "/beat-drops", label: "Beat Drops", icon: Music2, bookmarkFont: true },
  { href: "/demo", label: "Demo Coin", icon: Sparkles, bookmarkFont: true },
  { href: "/vault", label: "My Vault", icon: Layers, bookmarkFont: true },
  { href: "/watchlist", label: "Watchlist", icon: Star, bookmarkFont: true },
  { href: "/history", label: "History", icon: History, bookmarkFont: true },
  { href: "/dictionary", label: "Dictionary", icon: BookOpen, bookmarkFont: true },
];

export const DEV_NAV: NavItem[] = [
  { href: "/launch", label: "Launch Token", icon: Coins, devOnly: true },
];

export const ALL_NAV_ITEMS: NavItem[] = [...MAIN_NAV, ...DEV_NAV];

export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href);
}

export function filterVisibleNavItems(
  items: NavItem[],
  navVisibility: Record<string, boolean>,
): NavItem[] {
  return items.filter((item) => item.pinned || navVisibility[item.href] !== false);
}

export interface NavLayoutScale {
  navGap: string;
  navPadding: string;
  itemClass: string;
  iconClass: string;
  bookmarkText: string;
  regularText: string;
  stretchItems: boolean;
}

export function getNavLayoutScale(visibleCount: number, devCompact: boolean): NavLayoutScale {
  if (devCompact) {
    return {
      navGap: "gap-1",
      navPadding: "px-2.5 py-3",
      itemClass: "gap-2.5 rounded-lg px-3 py-2.5",
      iconClass: "h-4 w-4",
      bookmarkText: "font-bookmark text-base",
      regularText: "text-sm",
      stretchItems: visibleCount <= 6,
    };
  }

  if (visibleCount <= 5) {
    return {
      navGap: "gap-2",
      navPadding: "px-3 py-5",
      itemClass: "gap-4 rounded-xl px-4 py-5",
      iconClass: "h-5 w-5",
      bookmarkText: "font-bookmark text-xl",
      regularText: "text-base",
      stretchItems: true,
    };
  }

  if (visibleCount <= 8) {
    return {
      navGap: "gap-1.5",
      navPadding: "px-3 py-4",
      itemClass: "gap-3.5 rounded-xl px-4 py-3.5",
      iconClass: "h-5 w-5",
      bookmarkText: "font-bookmark text-lg",
      regularText: "text-base",
      stretchItems: true,
    };
  }

  return {
    navGap: "gap-1",
    navPadding: "px-3 py-3",
    itemClass: "gap-3 rounded-xl px-4 py-2.5",
    iconClass: "h-4 w-4",
    bookmarkText: "font-bookmark text-base",
    regularText: "text-sm",
    stretchItems: false,
  };
}

export const MOBILE_NAV = MAIN_NAV.filter((item) =>
  [
    "/",
    "/feed",
    "/announcements",
    "/leaderboard",
    "/premiere",
    "/beat-drops",
    "/vault",
    "/watchlist",
    "/history",
    "/dictionary",
  ].includes(item.href),
);

import {
  Coins,
  Layers,
  Megaphone,
  Music2,
  Newspaper,
  Package,
  Rocket,
  Eye,
  FileText,
  Star,
  Trophy,
  UserPlus,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  devOnly?: boolean;
  bookmarkFont?: boolean;
  /** Cannot be hidden in settings (e.g. Market home). */
  pinned?: boolean;
}

export const MAIN_NAV: NavItem[] = [
  { href: "/market", label: "Market", icon: Eye, bookmarkFont: true, pinned: true },
  { href: "/hoarding", label: "Hoarding", icon: Package, bookmarkFont: true },
  { href: "/feed", label: "Feed", icon: Newspaper, bookmarkFont: true },
  { href: "/announcements", label: "Announcements", icon: Megaphone, bookmarkFont: true },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy, bookmarkFont: true },
  { href: "/premiere", label: "Premiere", icon: Rocket, bookmarkFont: true },
  { href: "/beat-drops", label: "Beat Drops", icon: Music2, bookmarkFont: true },
  { href: "/demo", label: "Demo Coin", icon: FileText, bookmarkFont: true },
  { href: "/vault", label: "My Vault", icon: Layers, bookmarkFont: true },
  { href: "/watchlist", label: "Watchlist", icon: Star, bookmarkFont: true },
  { href: "/following", label: "Following", icon: UserPlus, bookmarkFont: true },
];

export const DEV_NAV: NavItem[] = [
  { href: "/launch", label: "Launch Token", icon: Coins, devOnly: true },
];

export const ALL_NAV_ITEMS: NavItem[] = [...MAIN_NAV, ...DEV_NAV];

export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/market") return pathname === "/market";
  if (href === "/hoarding") return pathname === "/hoarding";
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
}

export function getNavLayoutScale(visibleCount: number, devCompact: boolean): NavLayoutScale {
  const count = Math.max(visibleCount, 1);

  if (devCompact) {
    if (count <= 7) {
      return {
        navGap: "gap-1",
        navPadding: "px-2.5 py-3",
        itemClass: "flex-1 gap-3 rounded-lg px-3 py-2",
        iconClass: "h-5 w-5",
        bookmarkText: "text-base",
        regularText: "text-sm",
      };
    }
    if (count <= 10) {
      return {
        navGap: "gap-0.5",
        navPadding: "px-2.5 py-2",
        itemClass: "flex-1 gap-2.5 rounded-lg px-3 py-1.5",
        iconClass: "h-4 w-4",
        bookmarkText: "text-sm",
        regularText: "text-sm",
      };
    }
    return {
      navGap: "gap-0.5",
      navPadding: "px-2.5 py-2",
      itemClass: "gap-2.5 rounded-lg px-3 py-1.5",
      iconClass: "h-4 w-4",
      bookmarkText: "text-sm",
      regularText: "text-sm",
    };
  }

  if (count <= 8) {
    return {
      navGap: "gap-1",
      navPadding: "px-3 py-4",
      itemClass: "flex-1 gap-3.5 rounded-lg px-3 py-2",
      iconClass: "h-5 w-5",
      bookmarkText: "text-lg",
      regularText: "text-base",
    };
  }
  if (count <= 11) {
    return {
      navGap: "gap-0.5",
      navPadding: "px-3 py-3",
      itemClass: "flex-1 gap-3 rounded-lg px-3 py-1.5",
      iconClass: "h-4 w-4",
      bookmarkText: "text-base",
      regularText: "text-sm",
    };
  }
  return {
    navGap: "gap-0.5",
    navPadding: "px-3 py-2",
    itemClass: "gap-3 rounded-lg px-3 py-1.5",
    iconClass: "h-4 w-4",
    bookmarkText: "text-sm",
    regularText: "text-sm",
  };
}

export const MOBILE_NAV = MAIN_NAV.filter((item) =>
  [
    "/market",
    "/hoarding",
    "/feed",
    "/announcements",
    "/leaderboard",
    "/premiere",
    "/beat-drops",
    "/vault",
    "/watchlist",
  ].includes(item.href),
);

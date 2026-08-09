import {
  BookOpen,
  Coins,
  History,
  Layers,
  Megaphone,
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
}

export const MAIN_NAV: NavItem[] = [
  { href: "/", label: "Trade", icon: Shield, bookmarkFont: true },
  { href: "/feed", label: "Feed", icon: Newspaper, bookmarkFont: true },
  { href: "/announcements", label: "Announcements", icon: Megaphone, bookmarkFont: true },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy, bookmarkFont: true },
  { href: "/premiere", label: "Premiere", icon: Rocket, bookmarkFont: true },
  { href: "/demo", label: "Demo Coin", icon: Sparkles, bookmarkFont: true },
  { href: "/vault", label: "My Vault", icon: Layers, bookmarkFont: true },
  { href: "/watchlist", label: "Watchlist", icon: Star, bookmarkFont: true },
  { href: "/history", label: "History", icon: History, bookmarkFont: true },
  { href: "/dictionary", label: "Dictionary", icon: BookOpen, bookmarkFont: true },
];

export const DEV_NAV: NavItem[] = [
  { href: "/launch", label: "Launch Token", icon: Coins, devOnly: true },
];

export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href);
}

export const MOBILE_NAV = MAIN_NAV.filter((item) =>
  ["/", "/feed", "/announcements", "/leaderboard", "/premiere", "/vault", "/watchlist", "/history", "/dictionary"].includes(
    item.href,
  ),
);

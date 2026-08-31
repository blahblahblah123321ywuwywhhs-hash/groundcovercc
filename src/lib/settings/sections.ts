import {
  Bell,
  BookOpen,
  Globe,
  History,
  LayoutGrid,
  Palette,
  SlidersHorizontal,
  TrendingUp,
  User,
  type LucideIcon,
} from "lucide-react";

export interface SettingsSectionDef {
  id: string;
  label: string;
  icon: LucideIcon;
}

export const SETTINGS_SECTIONS: SettingsSectionDef[] = [
  { id: "account", label: "Account", icon: User },
  { id: "language", label: "Language", icon: Globe },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "trading", label: "Trading", icon: TrendingUp },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "sidebar", label: "Sidebar", icon: LayoutGrid },
  { id: "history", label: "Trade history", icon: History },
  { id: "dictionary", label: "Dictionary", icon: BookOpen },
  { id: "data", label: "Data", icon: LayoutGrid },
  { id: "metrics", label: "Token metrics", icon: SlidersHorizontal },
];

export function settingsSectionId(id: string): string {
  return `settings-${id}`;
}

export function parseSettingsHash(hash: string): string | null {
  const raw = hash.replace(/^#/, "").trim();
  if (!raw) return null;
  const match = SETTINGS_SECTIONS.find((section) => section.id === raw);
  return match?.id ?? null;
}

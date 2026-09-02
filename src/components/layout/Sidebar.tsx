"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { ChevronLeft, ChevronRight, Shield } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { BRAND_NAME } from "@/lib/constants";
import { DEV_NAV, filterVisibleNavItems, getNavLayoutScale, isNavActive, MAIN_NAV } from "@/lib/navigation";
import { getNavLabel } from "@/lib/experience/labels";
import { useExperience } from "@/lib/experience/useExperience";
import { useSettings } from "@/lib/settings/context";
import { cn } from "@/lib/utils";
import type { useSidebarToggle } from "./useSidebarToggle";

type SidebarControl = ReturnType<typeof useSidebarToggle>;

interface SidebarProps extends SidebarControl {}

function SidebarToggleButton({
  visible,
  compact,
  toggleSidebar,
}: Pick<SidebarControl, "visible" | "toggleSidebar"> & { compact: boolean }) {
  return (
    <div
      className={cn(
        "group/toggle fixed top-0 z-50 hidden h-dvh w-5 lg:block",
        visible ? (compact ? "left-[calc(13rem-10px)]" : "left-[calc(15rem-10px)]") : "left-0",
      )}
    >
      <button
        type="button"
        onClick={toggleSidebar}
        className={cn(
          "sidebar-toggle absolute top-1/2 flex -translate-y-1/2 items-center justify-center opacity-0 transition-[opacity,transform,border-color,color] duration-200 group-hover/toggle:opacity-100 focus-visible:opacity-100",
          visible
            ? "-translate-x-1/2 rounded-lg border border-purple-900/40"
            : "translate-x-0 rounded-r-lg border border-l-0 border-purple-900/40",
          compact ? "h-8 w-8" : "h-10 w-10",
          "bg-[#0a0a0f] text-zinc-400 shadow-lg shadow-black/40 hover:border-violet-500/40 hover:text-violet-300",
        )}
        aria-label={visible ? "Hide navigation" : "Show navigation"}
        title={visible ? "Hide sidebar" : "Show sidebar"}
      >
        {visible ? (
          <ChevronLeft className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
        ) : (
          <ChevronRight className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
        )}
      </button>
    </div>
  );
}

export function Sidebar({ visible, toggleSidebar }: SidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { settings } = useSettings();
  const { isFanSimple } = useExperience();
  const isDev = session?.user?.mode === "dev";
  const compact = isDev;
  const [isAdmin, setIsAdmin] = useState(Boolean(session?.user?.isAdmin));

  useEffect(() => {
    if (session?.user?.isAdmin) {
      setIsAdmin(true);
      return;
    }

    fetch("/api/me/access")
      .then(async (response) => {
        const json = (await response.json()) as { isAdmin?: boolean };
        if (response.ok) setIsAdmin(Boolean(json.isAdmin));
      })
      .catch(() => {
        // Ignore — fall back to session flag.
      });
  }, [session?.user?.isAdmin]);

  const mainItems = useMemo(
    () => filterVisibleNavItems(MAIN_NAV, settings.navVisibility),
    [settings.navVisibility],
  );

  const devItems = useMemo(() => {
    if (!isDev) return [];
    return filterVisibleNavItems(DEV_NAV, settings.navVisibility);
  }, [isDev, settings.navVisibility]);

  const visibleCount = mainItems.length + devItems.length + (isAdmin ? 1 : 0);
  const layout = getNavLayoutScale(visibleCount, compact);
  const sidebarWidth = compact ? "w-52" : "w-60";
  const navScrollable = visibleCount > 12;
  const fillSidebar = !navScrollable;

  const navLinkClass = (active: boolean, bookmarkFont?: boolean) =>
    cn(
      "font-bookmark flex shrink-0 items-center transition-colors",
      layout.itemClass,
      fillSidebar && "min-h-0 flex-1",
      bookmarkFont ? layout.bookmarkText : layout.regularText,
      active
        ? "bg-violet-500/10 text-violet-300"
        : "text-zinc-400 hover:bg-violet-500/10 hover:text-zinc-200",
    );

  return (
    <div
      className={cn(
        "sidebar-rail relative hidden h-dvh shrink-0 lg:block",
        visible ? sidebarWidth : "w-0 overflow-visible",
      )}
    >
      <div className="h-dvh overflow-hidden">
        <aside
          className={cn(
            "sidebar-panel font-proxima-regular flex h-dvh flex-col overflow-hidden border-r border-purple-900/25 bg-app-sidebar",
            sidebarWidth,
            visible ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <Link
            href="/market"
            className={cn(
              "flex items-center border-b border-purple-900/25 transition hover:bg-violet-500/5",
              compact ? "gap-2.5 px-4 py-3.5" : "gap-3 px-5 py-5",
            )}
          >
            <BrandLogo
              size={compact ? "sidebarDev" : "sidebar"}
              variant="auto"
              priority
            />
            <div>
              <p className={cn("text-zinc-100", compact ? "text-sm" : "text-base")}>
                {BRAND_NAME}
              </p>
              <p className={cn("text-zinc-500", compact ? "text-xs" : "text-sm")}>
                {isDev ? "Rap Dev" : isFanSimple ? "For fans" : "Trading"}
              </p>
            </div>
          </Link>

          <nav
            className={cn(
              "flex min-h-0 flex-1 flex-col",
              navScrollable ? "overflow-y-auto scrollbar-none" : "overflow-hidden",
              fillSidebar && "justify-stretch",
              layout.navGap,
              layout.navPadding,
            )}
          >
            {mainItems.map(({ href, label, icon: Icon, bookmarkFont }) => (
              <Link
                key={href}
                href={href}
                className={navLinkClass(isNavActive(pathname, href), bookmarkFont)}
              >
                <Icon className={cn("shrink-0", layout.iconClass)} />
                {getNavLabel({ href, label, icon: Icon, bookmarkFont }, isFanSimple)}
              </Link>
            ))}

            {devItems.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={navLinkClass(isNavActive(pathname, href))}
              >
                <Icon className={cn("shrink-0", layout.iconClass)} />
                {getNavLabel({ href, label, icon: Icon }, isFanSimple)}
              </Link>
            ))}

            {isAdmin && (
              <Link
                href="/admin"
                className={navLinkClass(isNavActive(pathname, "/admin"))}
              >
                <Shield className={cn("shrink-0", layout.iconClass)} />
                Admin
              </Link>
            )}
          </nav>

          <div
            className={cn(
              "shrink-0 border-t border-purple-900/25 leading-relaxed text-zinc-500",
              compact ? "p-4 text-xs" : "p-5 text-sm",
            )}
          >
            Trade fast. Stack what you love.
          </div>
        </aside>
      </div>

      <SidebarToggleButton visible={visible} compact={compact} toggleSidebar={toggleSidebar} />
    </div>
  );
}

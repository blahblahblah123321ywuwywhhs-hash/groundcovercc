"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { ChevronLeft, ChevronRight, Shield } from "lucide-react";
import { BrandWordmark } from "@/components/brand/BrandWordmark";
import { SidebarMoreMenu } from "@/components/layout/SidebarMoreMenu";
import { DEV_NAV, filterVisibleNavItems, getNavLayoutScale, isNavActive, MAIN_NAV } from "@/lib/navigation";
import { getNavLabel } from "@/lib/experience/labels";
import { useExperience } from "@/lib/experience/useExperience";
import { useSettings } from "@/lib/settings/context";
import { getNavIconAccentClass } from "@/lib/ui/accent-colors";
import { cn } from "@/lib/utils";
import type { useSidebarToggle } from "./useSidebarToggle";

type SidebarControl = ReturnType<typeof useSidebarToggle>;

interface SidebarProps extends SidebarControl {}

function SidebarToggleButton({
  visible,
  compact,
  toggleSidebar,
}: Pick<SidebarControl, "visible" | "toggleSidebar"> & { compact: boolean }) {
  const [leaving, setLeaving] = useState(false);
  const leaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
    };
  }, []);

  const handleToggle = () => {
    setLeaving(true);
    if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
    leaveTimerRef.current = setTimeout(() => setLeaving(false), 2600);
    toggleSidebar();
  };

  return (
    <div
      className={cn(
        "sidebar-toggle-rail group/toggle fixed top-0 z-50 hidden h-dvh w-5 lg:block",
        visible ? (compact ? "left-[calc(13rem-10px)]" : "left-[calc(15rem-10px)]") : "left-0",
      )}
    >
      <button
        type="button"
        onClick={handleToggle}
        className={cn(
          "sidebar-toggle absolute top-1/2 flex -translate-y-1/2 items-center justify-center",
          visible ? "-translate-x-1/2 rounded-lg" : "translate-x-0 rounded-r-lg",
          compact ? "h-8 w-8" : "h-10 w-10",
          "bg-zinc-900/95 text-zinc-400 shadow-lg shadow-black/50 hover:text-zinc-200",
          leaving && "sidebar-toggle-leaving",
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

  const navLinkClass = (active: boolean, bookmarkFont?: boolean) =>
    cn(
      "font-bookmark flex items-center transition-colors",
      !fillNav && "shrink-0",
      layout.itemClass,
      bookmarkFont ? layout.bookmarkText : layout.regularText,
      active
        ? "bg-zinc-800/90 text-zinc-100"
        : "text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200",
    );

  const fillNav = layout.itemClass.includes("flex-1");

  return (
    <div
      className={cn(
        "sidebar-rail relative hidden h-dvh shrink-0 lg:block",
        visible ? sidebarWidth : "w-0 overflow-visible",
      )}
      data-sidebar-open={visible ? "true" : "false"}
    >
      <div className="h-dvh overflow-hidden">
        <aside
          className={cn(
            "sidebar-panel font-proxima-regular flex h-dvh flex-col overflow-hidden bg-app-sidebar",
            sidebarWidth,
            visible ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <Link
            href="/market"
            className={cn(
              "flex shrink-0 items-center transition hover:bg-zinc-800/40",
              compact ? "px-4 py-3.5" : "px-4 py-5",
            )}
          >
            <BrandWordmark
              compact={compact}
              tagline={isDev ? "Rap Dev" : isFanSimple ? "For fans" : "Trading"}
              taglineItalic={isDev}
            />
          </Link>

          <nav
            className={cn(
              "flex min-h-0 flex-1 flex-col overflow-y-auto scrollbar-none",
              fillNav && "justify-stretch",
              layout.navGap,
              layout.navPadding,
            )}
          >
            {mainItems.map(({ href, label, icon: Icon, bookmarkFont }) => {
              const active = isNavActive(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={navLinkClass(active, bookmarkFont)}
                >
                  <Icon
                    className={cn(
                      "shrink-0",
                      layout.iconClass,
                      getNavIconAccentClass(href, active),
                    )}
                  />
                  {getNavLabel({ href, label, icon: Icon, bookmarkFont }, isFanSimple)}
                </Link>
              );
            })}

            {devItems.map(({ href, label, icon: Icon }) => {
              const active = isNavActive(pathname, href);
              return (
                <Link key={href} href={href} className={navLinkClass(active)}>
                  <Icon
                    className={cn(
                      "shrink-0",
                      layout.iconClass,
                      getNavIconAccentClass(href, active),
                    )}
                  />
                  {getNavLabel({ href, label, icon: Icon }, isFanSimple)}
                </Link>
              );
            })}

            {isAdmin && (
              <Link
                href="/admin"
                className={navLinkClass(isNavActive(pathname, "/admin"))}
              >
                <Shield
                  className={cn(
                    "shrink-0",
                    layout.iconClass,
                    getNavIconAccentClass("/admin", isNavActive(pathname, "/admin")),
                  )}
                />
                Admin
              </Link>
            )}

            <SidebarMoreMenu
              compact={compact}
              variant="nav"
              itemClass={layout.itemClass}
              iconClass={layout.iconClass}
            />
          </nav>

          <p
            className={cn(
              "mt-auto shrink-0 border-t border-zinc-800/40 leading-relaxed text-zinc-600",
              compact ? "px-4 py-2.5 text-[10px]" : "px-4 py-3 text-xs",
            )}
          >
            Trade fast. Stack what you{" "}
            <span className="text-amber-500/70">love</span>.
          </p>
        </aside>
      </div>

      <SidebarToggleButton visible={visible} compact={compact} toggleSidebar={toggleSidebar} />
    </div>
  );
}

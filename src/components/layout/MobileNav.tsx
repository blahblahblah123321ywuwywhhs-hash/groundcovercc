"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Menu } from "lucide-react";
import { filterVisibleNavItems, MOBILE_NAV, isNavActive } from "@/lib/navigation";
import { getNavLabel } from "@/lib/experience/labels";
import { useExperience } from "@/lib/experience/useExperience";
import { useSettings } from "@/lib/settings/context";
import { cn } from "@/lib/utils";

const AUTO_HIDE_MS = 2000;

export function MobileNav() {
  const pathname = usePathname();
  const { settings } = useSettings();
  const { isFanSimple, isNative } = useExperience();
  const [visible, setVisible] = useState(true);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const navItems = useMemo(
    () => filterVisibleNavItems(MOBILE_NAV, settings.navVisibility),
    [settings.navVisibility],
  );

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const scheduleHide = useCallback(() => {
    clearHideTimer();
    hideTimerRef.current = setTimeout(() => setVisible(false), AUTO_HIDE_MS);
  }, [clearHideTimer]);

  const showNav = useCallback(() => {
    setVisible(true);
    scheduleHide();
  }, [scheduleHide]);

  useEffect(() => {
    setVisible(true);
    scheduleHide();
    return clearHideTimer;
  }, [pathname, scheduleHide, clearHideTimer]);

  useEffect(() => clearHideTimer, [clearHideTimer]);

  return (
    <div className={cn("relative lg:hidden", isNative && "hidden")}>
      {!visible && (
        <button
          type="button"
          onClick={showNav}
          className="mb-3 inline-flex items-center gap-2 rounded-full border border-purple-900/30 bg-zinc-900/70 px-3 py-1.5 text-xs text-zinc-400 transition hover:border-violet-500/30 hover:text-violet-300"
          aria-label="Show navigation"
        >
          <Menu className="h-3.5 w-3.5" />
          Menu
        </button>
      )}

      <div
        onMouseEnter={clearHideTimer}
        onMouseLeave={scheduleHide}
        onTouchStart={clearHideTimer}
        onTouchEnd={scheduleHide}
        className={cn(
          "overflow-hidden transition-all duration-300 ease-out",
          visible ? "mb-4 max-h-24 opacity-100" : "mb-0 max-h-0 opacity-0 pointer-events-none",
        )}
      >
        <div className="flex gap-2 overflow-x-auto pb-1">
          {navItems.map(({ href, label, icon: Icon, bookmarkFont }) => (
            <Link
              key={href}
              href={href}
              onClick={scheduleHide}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-1.5 text-sm transition",
                bookmarkFont && "font-bookmark",
                isNavActive(pathname, href)
                  ? "border-violet-500/30 bg-violet-500/10 text-violet-300"
                  : "border-purple-900/25 text-zinc-500 hover:text-zinc-300",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {getNavLabel({ href, label, icon: Icon, bookmarkFont }, isFanSimple)}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

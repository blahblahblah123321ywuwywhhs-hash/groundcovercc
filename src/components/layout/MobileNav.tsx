"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Menu } from "lucide-react";
import { filterVisibleNavItems, MOBILE_NAV, isNavActive } from "@/lib/navigation";
import { getNavLabel } from "@/lib/experience/labels";
import { useExperience } from "@/lib/experience/useExperience";
import { useSettings } from "@/lib/settings/context";
import { getNavIconAccentClass } from "@/lib/ui/accent-colors";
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
          className="mb-1.5 inline-flex items-center gap-2 rounded-full border border-zinc-800/50 bg-zinc-900/70 px-3 py-1.5 text-xs text-zinc-400 transition hover:border-zinc-600/50 hover:text-zinc-300"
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
          visible ? "mb-2 max-h-24 opacity-100" : "mb-0 max-h-0 opacity-0 pointer-events-none",
        )}
      >
        <div className="flex gap-2 overflow-x-auto pb-1">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = isNavActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                onClick={scheduleHide}
                className={cn(
                  "font-proxima-regular inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-1.5 text-sm transition",
                  active
                    ? "border-zinc-600/50 bg-zinc-800/50 text-zinc-300"
                    : "border-zinc-800/40 text-zinc-500 hover:text-zinc-300",
                )}
              >
                <Icon className={cn("h-3.5 w-3.5", getNavIconAccentClass(href, active))} />
                {getNavLabel({ href, label, icon: Icon }, isFanSimple)}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

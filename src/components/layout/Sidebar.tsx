"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { ChevronRight, Shield, Zap } from "lucide-react";
import { BRAND_NAME } from "@/lib/constants";
import { DEV_NAV, isNavActive, MAIN_NAV } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const AUTO_HIDE_MS = 2000;

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isDev = session?.user?.mode === "dev";
  const [isAdmin, setIsAdmin] = useState(Boolean(session?.user?.isAdmin));
  const [visible, setVisible] = useState(true);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  const showSidebar = useCallback(() => {
    setVisible(true);
    scheduleHide();
  }, [scheduleHide]);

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

  useEffect(() => {
    setVisible(true);
    scheduleHide();
    return clearHideTimer;
  }, [pathname, scheduleHide, clearHideTimer]);

  useEffect(() => clearHideTimer, [clearHideTimer]);

  return (
    <>
      {!visible && (
        <button
          type="button"
          onMouseEnter={showSidebar}
          onFocus={showSidebar}
          onClick={showSidebar}
          className="fixed left-0 top-1/2 z-40 hidden -translate-y-1/2 rounded-r-lg border border-l-0 border-purple-900/30 bg-[#06060a]/95 px-1.5 py-4 text-zinc-500 backdrop-blur-sm transition hover:border-violet-500/30 hover:text-violet-300 lg:flex"
          aria-label="Show navigation"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      )}

      <aside
        onMouseEnter={clearHideTimer}
        onMouseLeave={scheduleHide}
        onFocus={clearHideTimer}
        onBlur={scheduleHide}
        className={cn(
          "fixed left-0 top-0 z-40 hidden h-dvh w-60 flex-col border-r border-purple-900/25 bg-[#06060a] shadow-2xl shadow-black/40 transition-transform duration-300 ease-out lg:flex",
          visible ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center gap-3 border-b border-purple-900/25 px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-500/15 text-violet-400">
            <Zap className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold text-zinc-100">{BRAND_NAME}</p>
            <p className="text-sm text-zinc-500">{isDev ? "Rap Dev" : "Trading"}</p>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-1.5 overflow-hidden px-3 py-4">
          {MAIN_NAV.map(({ href, label, icon: Icon, bookmarkFont }) => (
            <Link
              key={href}
              href={href}
              onClick={scheduleHide}
              className={cn(
                "flex items-center gap-3.5 rounded-xl px-4 py-3.5 transition-colors",
                bookmarkFont ? "font-bookmark text-lg" : "text-base",
                isNavActive(pathname, href)
                  ? "bg-violet-500/10 text-violet-300"
                  : "text-zinc-400 hover:bg-violet-500/10 hover:text-zinc-200",
              )}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {label}
            </Link>
          ))}

          {(isDev || isAdmin) &&
            DEV_NAV.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                onClick={scheduleHide}
                className={cn(
                  "flex items-center gap-3.5 rounded-xl px-4 py-3.5 text-base transition-colors",
                  isNavActive(pathname, href)
                    ? "bg-violet-500/10 text-violet-300"
                    : "text-zinc-400 hover:bg-violet-500/10 hover:text-zinc-200",
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {label}
              </Link>
            ))}

          {isAdmin && (
            <Link
              href="/admin"
              onClick={scheduleHide}
              className={cn(
                "flex items-center gap-3.5 rounded-xl px-4 py-3.5 text-base transition-colors",
                isNavActive(pathname, "/admin")
                  ? "bg-violet-500/10 text-violet-300"
                  : "text-zinc-400 hover:bg-violet-500/10 hover:text-zinc-200",
              )}
            >
              <Shield className="h-5 w-5 shrink-0" />
              Admin
            </Link>
          )}
        </nav>

        <div className="shrink-0 border-t border-purple-900/25 p-5 text-sm leading-relaxed text-zinc-500">
          Trade fast. Hoard in your vault.
        </div>
      </aside>
    </>
  );
}

"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { ChevronLeft, ChevronRight, Shield } from "lucide-react";
import { BRAND_NAME } from "@/lib/constants";
import { DEV_NAV, isNavActive, MAIN_NAV } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import type { useSidebarToggle } from "./useSidebarToggle";

type SidebarControl = ReturnType<typeof useSidebarToggle>;

interface SidebarProps extends SidebarControl {}

function SidebarToggleButton({
  visible,
  toggleSidebar,
}: Pick<SidebarControl, "visible" | "toggleSidebar">) {
  return (
    <button
      type="button"
      onClick={toggleSidebar}
      className={cn(
        "sidebar-toggle fixed top-1/2 z-50 hidden -translate-y-1/2 lg:flex",
        visible
          ? "left-60 -translate-x-1/2 rounded-lg border border-purple-900/40"
          : "left-0 translate-x-0 rounded-r-lg border border-l-0 border-purple-900/40",
        "bg-[#0a0a0f] text-zinc-400 shadow-lg shadow-black/40 hover:border-violet-500/40 hover:text-violet-300",
      )}
      aria-label={visible ? "Hide navigation" : "Show navigation"}
      title={visible ? "Hide sidebar" : "Show sidebar"}
    >
      <span className="flex h-10 w-10 items-center justify-center">
        {visible ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
      </span>
    </button>
  );
}

export function Sidebar({ visible, toggleSidebar }: SidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isDev = session?.user?.mode === "dev";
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

  return (
    <div
      data-sidebar-open={visible ? "true" : "false"}
      className={cn(
        "sidebar-rail relative hidden h-dvh shrink-0 lg:block",
        visible ? "w-60" : "w-0 overflow-visible",
      )}
    >
      <div className="h-dvh overflow-hidden">
        <aside
          className={cn(
            "sidebar-panel scrollbar-none flex h-dvh w-60 flex-col border-r border-purple-900/25 bg-[#06060a]",
            visible ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <Link
            href="/"
            className="flex items-center gap-3 border-b border-purple-900/25 px-5 py-5 transition hover:bg-violet-500/5"
          >
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl">
              <Image
                src="/brand/groundcover-logo.png"
                alt={BRAND_NAME}
                fill
                className="object-contain"
                priority
              />
            </div>
            <div>
              <p className="text-base font-bold text-zinc-100">{BRAND_NAME}</p>
              <p className="text-sm text-zinc-500">{isDev ? "Rap Dev" : "Trading"}</p>
            </div>
          </Link>

          <nav className="scrollbar-none flex flex-1 flex-col gap-1.5 overflow-hidden px-3 py-4">
            {MAIN_NAV.map(({ href, label, icon: Icon, bookmarkFont }) => (
              <Link
                key={href}
                href={href}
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
      </div>

      <SidebarToggleButton visible={visible} toggleSidebar={toggleSidebar} />
    </div>
  );
}

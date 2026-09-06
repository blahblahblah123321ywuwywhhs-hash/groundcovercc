"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  History,
  LayoutGrid,
  MoreHorizontal,
  Palette,
  Settings,
  Shield,
  Sparkles,
  User,
} from "lucide-react";
import { AppearanceModeToggle } from "@/components/settings/AppearanceModeToggle";
import { cn } from "@/lib/utils";

interface SidebarMoreMenuProps {
  compact?: boolean;
}

const QUICK_LINKS = [
  { href: "/settings", hash: "appearance", label: "Appearance", icon: Palette },
  { href: "/settings", hash: "sidebar", label: "Sidebar layout", icon: LayoutGrid },
  { href: "/settings", hash: "dictionary", label: "Dictionary", icon: BookOpen },
  { href: "/settings", hash: "history", label: "Trade history", icon: History },
  { href: "/profile/edit", label: "Edit profile", icon: User },
  { href: "/privacy", label: "Privacy", icon: Shield },
  { href: "/demo", label: "Practice terminal", icon: Sparkles },
] as const;

export function SidebarMoreMenu({ compact = false }: SidebarMoreMenuProps) {
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    if (open) {
      document.addEventListener("mousedown", onPointerDown);
      document.addEventListener("keydown", onKeyDown);
    }

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="sidebar-more-menu"
        className={cn(
          "flex w-full items-center justify-center gap-2 rounded-lg text-zinc-400 transition hover:bg-zinc-800/60 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500/50",
          compact ? "mx-2 mb-2 px-2 py-2.5" : "mx-3 mb-2 px-3 py-3",
          open && "bg-zinc-800/60 text-zinc-200",
        )}
      >
        <MoreHorizontal className={cn(compact ? "h-4 w-4" : "h-5 w-5")} aria-hidden />
        <span className={cn("font-medium", compact ? "text-xs" : "text-sm")}>More</span>
        <span className="sr-only">Open settings and accessibility menu</span>
      </button>

      {open && (
        <div
          id="sidebar-more-menu"
          role="menu"
          aria-label="More options"
          className={cn(
            "absolute bottom-full z-50 mb-2 overflow-hidden rounded-xl border border-zinc-800/50 bg-[#181818] shadow-2xl shadow-black/50",
            compact ? "left-2 right-2" : "left-3 right-3",
          )}
        >
          <div className="border-b border-zinc-800/40 px-3 py-2.5">
            <p className="text-xs font-semibold text-zinc-200">Quick access</p>
            <p className="mt-0.5 text-[10px] leading-snug text-zinc-500">
              Settings, appearance, and help without leaving the sidebar.
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 border-b border-zinc-800/40 px-3 py-2.5">
            <div>
              <p className="text-[11px] font-medium text-zinc-300">Theme</p>
              <p className="text-[10px] text-zinc-600">Light or dark mode</p>
            </div>
            <AppearanceModeToggle />
          </div>

          <ul className="max-h-[min(18rem,50dvh)] overflow-y-auto py-1">
            <li role="none">
              <Link
                href="/settings"
                role="menuitem"
                onClick={close}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 text-sm transition hover:bg-zinc-800/70",
                  pathname === "/settings" ? "text-zinc-100" : "text-zinc-400 hover:text-zinc-200",
                )}
              >
                <Settings className="h-4 w-4 shrink-0" />
                All settings
              </Link>
            </li>
            {QUICK_LINKS.map(({ href, label, icon: Icon, ...rest }) => {
              const hash = "hash" in rest ? rest.hash : undefined;
              const target = hash ? `${href}#${hash}` : href;
              const active = !hash && pathname.startsWith(href);

              return (
                <li key={`${href}-${hash ?? label}`} role="none">
                  <Link
                    href={target}
                    role="menuitem"
                    onClick={close}
                    className={cn(
                      "flex items-center gap-2.5 px-3 py-2 text-sm transition hover:bg-zinc-800/70",
                      active ? "text-zinc-100" : "text-zinc-400 hover:text-zinc-200",
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

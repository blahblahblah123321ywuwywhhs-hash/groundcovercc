"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { Shield, Zap } from "lucide-react";
import { BRAND_NAME } from "@/lib/constants";
import { DEV_NAV, isNavActive, MAIN_NAV } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function Sidebar() {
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
    <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r border-purple-900/25 bg-[#06060a] lg:flex">
      <div className="flex items-center gap-2 border-b border-purple-900/25 px-5 py-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/15 text-violet-400">
          <Zap className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-bold text-zinc-100">{BRAND_NAME}</p>
          <p className="text-xs text-zinc-500">{isDev ? "Rap Dev" : "Trading"}</p>
        </div>
      </div>

      <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-3">
        {MAIN_NAV.map(({ href, label, icon: Icon, bookmarkFont }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
              bookmarkFont && "font-bookmark text-base",
              isNavActive(pathname, href)
                ? "bg-violet-500/10 text-violet-300"
                : "text-zinc-400 hover:bg-violet-500/10 hover:text-zinc-200",
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        ))}

        {(isDev || isAdmin) &&
          DEV_NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                isNavActive(pathname, href)
                  ? "bg-violet-500/10 text-violet-300"
                  : "text-zinc-400 hover:bg-violet-500/10 hover:text-zinc-200",
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}

        {isAdmin && (
          <Link
            href="/admin"
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
              isNavActive(pathname, "/admin")
                ? "bg-violet-500/10 text-violet-300"
                : "text-zinc-400 hover:bg-violet-500/10 hover:text-zinc-200",
            )}
          >
            <Shield className="h-4 w-4" />
            Admin
          </Link>
        )}
      </nav>

      <div className="shrink-0 border-t border-purple-900/25 p-4 text-xs leading-relaxed text-zinc-500">
        Trade fast. Hoard in your vault.
      </div>
    </aside>
  );
}

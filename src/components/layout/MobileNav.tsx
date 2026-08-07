"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MOBILE_NAV, isNavActive } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const pathname = usePathname();

  return (
    <div className="mb-4 flex gap-2 overflow-x-auto pb-1 lg:hidden">
      {MOBILE_NAV.map(({ href, label, icon: Icon, bookmarkFont }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-1.5 text-sm transition",
            bookmarkFont && "font-bookmark",
            isNavActive(pathname, href)
              ? "border-violet-500/30 bg-violet-500/10 text-violet-300"
              : "border-purple-900/25 text-zinc-500 hover:text-zinc-300",
          )}
        >
          <Icon className="h-3.5 w-3.5" />
          {label}
        </Link>
      ))}
    </div>
  );
}

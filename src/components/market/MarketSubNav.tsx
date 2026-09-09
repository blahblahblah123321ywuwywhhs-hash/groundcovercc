"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/market", label: "Discover" },
  { href: "/hoarding", label: "Hoarding" },
] as const;

export function MarketSubNav() {
  const pathname = usePathname();

  return (
    <div className="flex gap-1 border-b border-zinc-800/40 px-3 lg:px-4">
      {TABS.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "border-b-2 px-3 py-2 text-sm font-medium transition",
              active
                ? "border-emerald-400 text-zinc-100"
                : "border-transparent text-zinc-500 hover:text-zinc-300",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}

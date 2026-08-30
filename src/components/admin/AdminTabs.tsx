"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin", label: "Users", exact: true },
  { href: "/admin/metrics", label: "Metrics", exact: false },
  { href: "/admin/payouts", label: "Payouts & earnings", exact: false },
  { href: "/admin/graduation-fees", label: "Graduation fees", exact: false },
] as const;

export function AdminTabs() {
  const pathname = usePathname();

  return (
    <div className="flex flex-wrap gap-2 border-b border-purple-900/25 pb-4">
      {TABS.map(({ href, label, exact }) => {
        const active = exact ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "rounded-lg px-3 py-2 text-sm transition-colors",
              active
                ? "bg-violet-500/10 text-violet-300"
                : "text-zinc-400 hover:bg-violet-500/10 hover:text-zinc-200",
            )}
          >
            {label}
          </Link>
        );
      })}
    </div>
  );
}

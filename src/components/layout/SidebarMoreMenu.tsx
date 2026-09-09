"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

interface SidebarMoreMenuProps {
  compact?: boolean;
  variant?: "nav" | "footer";
  itemClass?: string;
  iconClass?: string;
  className?: string;
}

export function SidebarMoreMenu({
  compact = false,
  variant = "nav",
  itemClass,
  iconClass = "h-4 w-4",
  className,
}: SidebarMoreMenuProps) {
  const pathname = usePathname();
  const isNav = variant === "nav";
  const active = pathname === "/settings" || pathname.startsWith("/settings/");

  return (
    <Link
      href="/settings"
      aria-label="Settings"
      title="Settings"
      className={cn(
        "relative shrink-0",
        isNav
          ? cn(
              "font-bookmark flex w-full items-center text-zinc-400 transition-colors hover:bg-zinc-800/60 hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500/50",
              itemClass?.includes("flex-1") ? itemClass : cn("shrink-0", itemClass),
              !itemClass?.includes("flex-1") &&
                (compact ? "gap-2.5 rounded-lg px-3 py-2.5" : "gap-3 rounded-xl px-4 py-2.5"),
              active && "bg-zinc-800/90 text-zinc-100",
            )
          : cn(
              "flex w-full items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-800/60 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500/50",
              compact ? "mx-2 mb-2 px-2 py-2.5" : "mx-3 mb-2 px-3 py-3",
              active && "bg-zinc-800/60 text-zinc-200",
            ),
        className,
      )}
    >
      <MoreHorizontal className={cn("shrink-0 text-zinc-500/70", iconClass)} aria-hidden />
    </Link>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers, Music2, Rocket, Sparkles } from "lucide-react";
import { isNavActive } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/market", label: "Discover", icon: Sparkles },
  { href: "/premiere", label: "Drops", icon: Rocket },
  { href: "/beat-drops", label: "Announce", icon: Music2 },
  { href: "/vault", label: "Stack", icon: Layers },
] as const;

export function NativeBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="font-proxima-regular fixed inset-x-0 bottom-0 z-30 border-t border-purple-900/30 bg-[#06060a]/95 backdrop-blur-xl lg:hidden native-bottom-nav"
      aria-label="Main navigation"
    >
      <div className="mx-auto flex max-w-lg items-stretch justify-around px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = isNavActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex min-w-[4.5rem] flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[10px] transition",
                active ? "text-violet-300" : "text-zinc-500 hover:text-zinc-300",
              )}
            >
              <Icon className={cn("h-5 w-5", active && "text-violet-400")} />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

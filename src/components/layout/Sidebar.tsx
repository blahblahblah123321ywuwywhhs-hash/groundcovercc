"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { Shield, Zap, Coins, Layers } from "lucide-react";
import { BRAND_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isDev = session?.user?.mode === "dev";

  return (
    <aside className="hidden w-56 shrink-0 border-r border-purple-900/25 bg-[#06060a] lg:flex lg:flex-col">
      <div className="flex items-center gap-2 border-b border-purple-900/25 px-5 py-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/15 text-violet-400">
          <Zap className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-bold text-zinc-100">{BRAND_NAME}</p>
          <p className="text-xs text-zinc-500">{isDev ? "Rap Dev" : "Trading"}</p>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-1 p-3">
        {isDev && (
          <Link
            href="/launch"
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
              pathname.startsWith("/launch")
                ? "bg-violet-500/10 text-violet-300"
                : "text-zinc-400 hover:bg-violet-500/10 hover:text-zinc-200",
            )}
          >
            <Coins className="h-4 w-4" />
            Launch Token
          </Link>
        )}

        <Link
          href="/"
          className={cn(
            "font-bookmark flex items-center gap-3 rounded-lg px-3 py-2.5 text-base transition-colors",
            pathname === "/"
              ? "bg-violet-500/10 text-violet-300"
              : "text-zinc-400 hover:bg-violet-500/10 hover:text-zinc-200",
          )}
        >
          <Shield className="h-4 w-4" />
          Trade
        </Link>

        <Link
          href="/vault"
          className={cn(
            "font-bookmark flex items-center gap-3 rounded-lg px-3 py-2.5 text-base transition-colors",
            pathname.startsWith("/vault")
              ? "bg-violet-500/10 text-violet-300"
              : "text-zinc-400 hover:bg-violet-500/10 hover:text-zinc-200",
          )}
        >
          <Layers className="h-4 w-4" />
          My Vault
        </Link>
      </nav>

      <div className="border-t border-purple-900/25 p-4 text-xs leading-relaxed text-zinc-500">
        Trade fast. Hoard in your vault.
      </div>
    </aside>
  );
}

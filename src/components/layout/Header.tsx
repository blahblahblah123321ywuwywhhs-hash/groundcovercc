"use client";

import { Suspense } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { UserMenu } from "@/components/auth/UserMenu";
import { NotificationsMenu } from "@/components/notifications/NotificationsMenu";
import { TokenSearchMenu } from "@/components/search/TokenSearchMenu";
import { WalletBalanceButton } from "@/components/wallet/WalletBalanceButton";
import { useExperience } from "@/lib/experience/useExperience";

export function Header() {
  const { data: session } = useSession();
  const { isFanSimple, isNative } = useExperience();

  return (
    <header className="sticky top-0 z-20 bg-app-header/95 backdrop-blur-xl">
      <div className="flex items-center gap-3 px-4 py-3 lg:px-6">
        {session?.user ? (
          <Suspense fallback={null}>
            <TokenSearchMenu />
          </Suspense>
        ) : (
          <div className="min-w-0 flex-1" />
        )}

        {!isFanSimple && (
          <div className="hidden items-center gap-2 rounded-lg bg-zinc-900/60 px-3 py-1.5 text-xs text-zinc-400 sm:flex">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400/90" />
            Solana mainnet
          </div>
        )}

        {!isNative && <WalletBalanceButton />}
        <NotificationsMenu />
        <UserMenu />

        {isFanSimple && (
          <Link
            href="/select-mode"
            className="hidden rounded-lg bg-zinc-900/60 px-2.5 py-1.5 text-[10px] uppercase tracking-wide text-zinc-500 hover:text-zinc-300 sm:inline"
          >
            Artist?
          </Link>
        )}
      </div>
    </header>
  );
}

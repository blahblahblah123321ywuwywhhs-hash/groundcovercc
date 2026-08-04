"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import dynamic from "next/dynamic";
import { Search } from "lucide-react";
import { UserMenu } from "@/components/auth/UserMenu";
import { SettingsMenu } from "@/components/settings/SettingsMenu";
import { searchQuerySchema } from "@/lib/security/validation";

const WalletMultiButton = dynamic(
  async () =>
    (await import("@solana/wallet-adapter-react-ui")).WalletMultiButton,
  { ssr: false },
);

export function Header() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");

  useEffect(() => {
    setQuery(searchParams.get("q") ?? "");
  }, [searchParams]);

  const onSubmit = useCallback(
    (event: React.FormEvent) => {
      event.preventDefault();
      const params = new URLSearchParams(searchParams.toString());

      const trimmed = query.trim();
      if (trimmed) {
        const parsed = searchQuerySchema.safeParse(trimmed);
        if (!parsed.success) return;
        params.set("q", parsed.data);
      } else {
        params.delete("q");
      }

      router.push(`/?${params.toString()}`);
    },
    [query, router, searchParams],
  );

  return (
    <header className="sticky top-0 z-20 border-b border-purple-900/25 bg-[#08080d]/90 backdrop-blur-xl">
      <div className="flex items-center gap-3 px-4 py-3 lg:px-6">
        {session?.user?.mode && (
          <form onSubmit={onSubmit} className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search token, symbol, or address..."
              maxLength={64}
              className="w-full rounded-lg border border-purple-900/30 bg-zinc-900/70 py-2 pl-10 pr-4 text-sm text-zinc-100 outline-none transition focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/30"
            />
          </form>
        )}

        <div className="hidden items-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/50 px-3 py-1.5 text-xs text-zinc-400 sm:flex">
          <span className="h-2 w-2 animate-pulse rounded-full bg-violet-400" />
          Mainnet
        </div>

        <WalletMultiButton className="!h-9 !rounded-xl !bg-violet-500 !px-4 !text-sm !font-normal !text-black hover:!bg-violet-400" />
        <SettingsMenu />
        <UserMenu />
      </div>
    </header>
  );
}

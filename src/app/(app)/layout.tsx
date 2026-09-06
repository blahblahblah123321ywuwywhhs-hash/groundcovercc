import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { SettingsProvider } from "@/lib/settings/context";
import { VaultProvider } from "@/lib/vault/context";
import { SolanaWalletProvider } from "@/components/wallet/SolanaWalletProvider";
import { WalletLinkEffect } from "@/components/wallet/WalletLinkEffect";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <SettingsProvider>
      <VaultProvider>
        <SolanaWalletProvider>
        <WalletLinkEffect />
        <Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center bg-[#0c0c0c] text-zinc-500">
              Loading…
            </div>
          }
        >
          <AppShell>{children}</AppShell>
        </Suspense>
        </SolanaWalletProvider>
      </VaultProvider>
    </SettingsProvider>
  );
}

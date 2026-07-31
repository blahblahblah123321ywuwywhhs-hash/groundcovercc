import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { SettingsProvider } from "@/lib/settings/context";
import { VaultProvider } from "@/lib/vault/context";
import { SolanaWalletProvider } from "@/components/wallet/SolanaWalletProvider";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <SettingsProvider>
      <VaultProvider>
        <SolanaWalletProvider>
        <Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center bg-[#030305] text-zinc-500">
              Loading terminal...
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

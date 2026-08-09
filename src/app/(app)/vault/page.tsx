import type { Metadata } from "next";
import { Suspense } from "react";
import { VaultView } from "@/components/vault/VaultView";
import { MobileNav } from "@/components/layout/MobileNav";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "My Vault",
  description: "Track your Solana holdings and quick-trade from your personal coin stack.",
  path: "/vault",
});

export default function VaultPage() {
  return (
    <>
      <Suspense fallback={null}>
        <MobileNav />
      </Suspense>
      <VaultView />
    </>
  );
}

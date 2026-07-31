import { VaultView } from "@/components/vault/VaultView";
import { MobileNav } from "@/components/layout/MobileNav";
import { Suspense } from "react";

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

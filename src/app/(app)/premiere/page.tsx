import { Suspense } from "react";
import { PremiereBoard } from "@/components/premiere/PremiereBoard";
import { MobileNav } from "@/components/layout/MobileNav";

export default function PremierePage() {
  return (
    <>
      <Suspense fallback={null}>
        <MobileNav />
      </Suspense>
      <PremiereBoard />
    </>
  );
}

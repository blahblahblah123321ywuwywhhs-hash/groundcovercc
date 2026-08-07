import { Suspense } from "react";
import { DemoCoinView } from "@/components/demo/DemoCoinView";
import { MobileNav } from "@/components/layout/MobileNav";

export default function DemoPage() {
  return (
    <>
      <Suspense fallback={null}>
        <MobileNav />
      </Suspense>
      <DemoCoinView />
    </>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { DemoCoinView } from "@/components/demo/DemoCoinView";
import { MobileNav } from "@/components/layout/MobileNav";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Demo Coin",
  description: "Practice trading with charts, bubble maps, and simulated buy/sell on GroundCover.",
  path: "/demo",
});

export default function DemoPage() {
  return (
    <>
      <Suspense fallback={null}>
        <MobileNav />
      </Suspense>
      <div className="-m-4 flex min-h-[calc(100dvh-4.5rem)] flex-col lg:-m-6">
        <DemoCoinView />
      </div>
    </>
  );
}

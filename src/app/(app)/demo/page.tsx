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
      <div className="flex h-full min-h-0 flex-col overflow-hidden">
        <DemoCoinView />
      </div>
    </>
  );
}

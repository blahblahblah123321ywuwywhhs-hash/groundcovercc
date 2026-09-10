import type { Metadata } from "next";
import { Suspense } from "react";
import { HoardingView } from "@/components/hoarding/HoardingView";
import { MarketSubNav } from "@/components/market/MarketSubNav";
import { MobileNav } from "@/components/layout/MobileNav";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Hoarding",
  description:
    "Most hoarded artist coins and top stackers on GroundCover — live holder concentration scores.",
  path: "/hoarding",
});

export default function HoardingPage() {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <Suspense fallback={null}>
        <MobileNav />
      </Suspense>
      <MarketSubNav />
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden p-4 lg:p-6">
        <HoardingView />
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { DiscoveryFeed } from "@/components/discovery/DiscoveryFeed";
import { MobileNav } from "@/components/layout/MobileNav";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Verified Launches",
  description: "Browse verified rapper memecoin launches with safety checks and live market data.",
  path: "/trade",
});

export default function TradePage() {
  return (
    <>
      <Suspense fallback={null}>
        <MobileNav />
      </Suspense>
      <Suspense fallback={<div className="text-zinc-500">Loading feed...</div>}>
        <DiscoveryFeed />
      </Suspense>
    </>
  );
}

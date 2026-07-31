import { Suspense } from "react";
import { DiscoveryFeed } from "@/components/discovery/DiscoveryFeed";
import { MobileNav } from "@/components/layout/MobileNav";

export default function HomePage() {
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

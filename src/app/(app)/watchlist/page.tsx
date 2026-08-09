import type { Metadata } from "next";
import { Suspense } from "react";
import { WatchlistView } from "@/components/watchlist/WatchlistView";
import { MobileNav } from "@/components/layout/MobileNav";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Watchlist",
  description: "Track memecoins you want to watch before you buy on GroundCover.",
  path: "/watchlist",
});

export default function WatchlistPage() {
  return (
    <>
      <Suspense fallback={null}>
        <MobileNav />
      </Suspense>
      <WatchlistView />
    </>
  );
}

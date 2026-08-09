import type { Metadata } from "next";
import { Suspense } from "react";
import { MoveFeedBoard } from "@/components/feed/MoveFeedBoard";
import { MobileNav } from "@/components/layout/MobileNav";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Big Moves Feed",
  description: "Live news board for pumps, dumps, and whale activity across Solana memecoins.",
  path: "/feed",
});

export default function FeedPage() {
  return (
    <>
      <Suspense fallback={null}>
        <MobileNav />
      </Suspense>
      <MoveFeedBoard />
    </>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { LeaderboardView } from "@/components/leaderboard/LeaderboardView";
import { MobileNav } from "@/components/layout/MobileNav";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Top 100 KOLs",
  description: "Top 100 KOL traders ranked by total profit and wins on GroundCover.",
  path: "/leaderboard",
});

export default function LeaderboardPage() {
  return (
    <>
      <Suspense fallback={null}>
        <MobileNav />
      </Suspense>
      <LeaderboardView />
    </>
  );
}

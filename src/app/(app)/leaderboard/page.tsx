import { Suspense } from "react";
import { LeaderboardView } from "@/components/leaderboard/LeaderboardView";
import { MobileNav } from "@/components/layout/MobileNav";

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

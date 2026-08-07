import { Suspense } from "react";
import { MoveFeedBoard } from "@/components/feed/MoveFeedBoard";
import { MobileNav } from "@/components/layout/MobileNav";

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

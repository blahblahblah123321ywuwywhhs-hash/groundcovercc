import type { Metadata } from "next";
import { Suspense } from "react";
import { FollowingView } from "@/components/follows/FollowingView";
import { MobileNav } from "@/components/layout/MobileNav";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Following",
  description: "Artists you follow on GroundCover for premiere drops and announcements.",
  path: "/following",
});

export default function FollowingPage() {
  return (
    <>
      <Suspense fallback={null}>
        <MobileNav />
      </Suspense>
      <FollowingView />
    </>
  );
}

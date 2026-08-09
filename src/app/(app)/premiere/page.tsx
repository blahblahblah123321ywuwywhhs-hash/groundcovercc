import type { Metadata } from "next";
import { Suspense } from "react";
import { PremiereBoard } from "@/components/premiere/PremiereBoard";
import { MobileNav } from "@/components/layout/MobileNav";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Premiere Launches",
  description: "Countdown launches and Rap Dev drop notifications on GroundCover.",
  path: "/premiere",
});

export default function PremierePage() {
  return (
    <>
      <Suspense fallback={null}>
        <MobileNav />
      </Suspense>
      <PremiereBoard />
    </>
  );
}

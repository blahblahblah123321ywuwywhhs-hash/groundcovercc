import type { Metadata } from "next";
import { Suspense } from "react";
import { AnnouncementsBoard } from "@/components/announcements/AnnouncementsBoard";
import { MobileNav } from "@/components/layout/MobileNav";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Announcements",
  description: "Video updates and live streams from verified Rap Devs on GroundCover.",
  path: "/announcements",
});

export default function AnnouncementsPage() {
  return (
    <>
      <Suspense fallback={null}>
        <MobileNav />
      </Suspense>
      <AnnouncementsBoard />
    </>
  );
}

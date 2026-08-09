import { Suspense } from "react";
import { AnnouncementsBoard } from "@/components/announcements/AnnouncementsBoard";
import { MobileNav } from "@/components/layout/MobileNav";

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

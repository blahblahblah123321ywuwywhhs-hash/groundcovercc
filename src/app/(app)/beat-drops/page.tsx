import type { Metadata } from "next";
import { MobileNav } from "@/components/layout/MobileNav";
import { BeatDropsBoard } from "@/components/snippets/BeatDropsBoard";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Beat Drops",
  description: "Unreleased beats and snippets from Rap Devs — preview, crop, and bid on exclusive beat drops.",
  path: "/beat-drops",
});

export default function BeatDropsPage() {
  return (
    <div className="space-y-6">
      <MobileNav />
      <div>
        <h1 className="text-xl font-semibold text-zinc-100">Beat Drops</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Rap Devs announce unreleased beats and snippets. Preview the crop and bid in SOL.
        </p>
      </div>
      <BeatDropsBoard />
    </div>
  );
}

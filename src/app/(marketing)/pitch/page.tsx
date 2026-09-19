import type { Metadata } from "next";
import { PitchOnePager } from "@/components/pitch/PitchOnePager";
import { BRAND_NAME } from "@/lib/constants";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Pitch",
  description: `${BRAND_NAME} — official fan coin pages, audience map vs social trading apps, and business model.`,
  path: "/pitch",
});

export default function PitchPage() {
  return <PitchOnePager />;
}

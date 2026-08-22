import type { Metadata } from "next";
import { SettingsSectionRedirect } from "@/components/settings/SettingsSectionRedirect";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Trade History",
  description: "Review your wins, losses, buys, and sells on GroundCover.",
  path: "/history",
});

export default function HistoryPage() {
  return <SettingsSectionRedirect section="history" />;
}

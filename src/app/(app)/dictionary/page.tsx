import type { Metadata } from "next";
import { SettingsSectionRedirect } from "@/components/settings/SettingsSectionRedirect";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Trading Dictionary",
  description: "Plain-language definitions for memecoin terms like bundled, snipers, retrace, and LP.",
  path: "/dictionary",
});

export default function DictionaryPage() {
  return <SettingsSectionRedirect section="dictionary" />;
}

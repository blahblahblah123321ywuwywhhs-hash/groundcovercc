import type { Metadata } from "next";
import { SettingsView } from "@/components/settings/SettingsView";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Settings",
  description: "Language, appearance, notifications, and token metrics for GroundCover.",
  path: "/settings",
  index: false,
});

export default function SettingsPage() {
  return <SettingsView />;
}

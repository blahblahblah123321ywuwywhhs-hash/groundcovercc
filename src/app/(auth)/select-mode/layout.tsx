import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Choose Mode",
  description: "Pick fan trading mode or Rap Dev mode on GroundCover.",
  path: "/select-mode",
  index: false,
});

export default function SelectModeLayout({ children }: { children: React.ReactNode }) {
  return children;
}

import type { Metadata } from "next";
import { PeoplePreviewExplorer } from "@/components/people/PeoplePreviewExplorer";

export const metadata: Metadata = {
  title: "People Preview",
  robots: { index: false, follow: false },
};

export default function PeoplePreviewPage() {
  return <PeoplePreviewExplorer />;
}

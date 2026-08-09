import type { Metadata } from "next";
import { Suspense } from "react";
import { DictionaryPanel } from "@/components/dictionary/DictionaryPanel";
import { MobileNav } from "@/components/layout/MobileNav";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Trading Dictionary",
  description: "Plain-language definitions for memecoin terms like bundled, snipers, retrace, and LP.",
  path: "/dictionary",
});

export default function DictionaryPage() {
  return (
    <>
      <Suspense fallback={null}>
        <MobileNav />
      </Suspense>
      <DictionaryPanel />
    </>
  );
}

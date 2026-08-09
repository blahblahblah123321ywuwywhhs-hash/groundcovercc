import { Suspense } from "react";
import { DictionaryPanel } from "@/components/dictionary/DictionaryPanel";
import { MobileNav } from "@/components/layout/MobileNav";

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

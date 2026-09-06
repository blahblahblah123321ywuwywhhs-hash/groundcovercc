import type { Metadata } from "next";
import { Suspense } from "react";
import { CryptoBubblesHome } from "@/components/home/CryptoBubblesHome";
import { MobileNav } from "@/components/layout/MobileNav";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Market Bubbles",
  description: "Explore verified rapper memecoins in a live bubble map with price movement and market size.",
  path: "/market",
});

export default function MarketPage() {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 px-3 pt-2 lg:hidden">
        <Suspense fallback={null}>
          <MobileNav />
        </Suspense>
      </div>
      <Suspense fallback={<div className="px-3 text-zinc-500">Loading market bubbles…</div>}>
        <CryptoBubblesHome />
      </Suspense>
    </div>
  );
}

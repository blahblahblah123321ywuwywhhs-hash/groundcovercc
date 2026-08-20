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
    <>
      <Suspense fallback={null}>
        <MobileNav />
      </Suspense>
      <Suspense fallback={<div className="text-zinc-500">Loading market bubbles…</div>}>
        <CryptoBubblesHome />
      </Suspense>
    </>
  );
}

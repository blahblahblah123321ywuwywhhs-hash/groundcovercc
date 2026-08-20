import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { LandingHome } from "@/components/home/LandingHome";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "GroundCover",
  description: "Rapper memecoin terminal for mainstream fans — artist-owned coins on Solana.",
  path: "/",
});

export default async function LandingPage() {
  const session = await auth();
  if (session?.user?.id) {
    redirect("/market");
  }

  return <LandingHome />;
}

import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { SiteSocialBar } from "@/components/layout/SiteSocialBar";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Sign In",
  description: "Sign in to GroundCover with email, Google, Apple, or Facebook to trade verified rapper memecoins on Solana.",
  path: "/login",
});

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>{children}</Suspense>
      <SiteSocialBar fixed />
    </>
  );
}

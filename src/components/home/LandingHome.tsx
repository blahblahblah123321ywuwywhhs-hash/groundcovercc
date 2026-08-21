import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { LandingBackgroundVideo } from "@/components/home/LandingBackgroundVideo";
import { AppStoreBadge, GooglePlayBadge } from "@/components/home/StoreBadges";
import { BRAND_NAME } from "@/lib/constants";

export function LandingHome() {
  return (
    <div className="landing-home relative min-h-screen overflow-hidden bg-black text-black">
      <LandingBackgroundVideo />

      <div className="pointer-events-none absolute inset-0 z-[1] bg-white/10" aria-hidden />

      <header className="absolute right-0 top-0 z-20 flex items-center gap-3 px-5 py-5 sm:px-8 sm:py-6">
        <AppStoreBadge />
        <GooglePlayBadge />
        <Link
          href="/login"
          className="rounded-full bg-black px-6 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800"
        >
          Login
        </Link>
      </header>

      <main className="relative z-10 flex min-h-screen flex-col items-center justify-center px-6">
        <div className="flex flex-col items-center">
          <BrandLogo size="landing" variant="web" priority />
          <h1
            className="font-trebuc mt-10 text-center text-4xl font-bold tracking-[0.32em] text-black sm:text-5xl"
            style={{ paddingLeft: "0.16em" }}
          >
            {BRAND_NAME.toUpperCase()}
          </h1>
        </div>
      </main>
    </div>
  );
}

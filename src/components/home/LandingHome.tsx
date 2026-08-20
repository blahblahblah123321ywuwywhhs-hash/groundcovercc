import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { AppStoreBadge, GooglePlayBadge } from "@/components/home/StoreBadges";
import { BRAND_NAME } from "@/lib/constants";

const LANDING_VIDEO = "/landing/background.mov";

export function LandingHome() {
  return (
    <div className="landing-home relative min-h-screen overflow-hidden bg-black text-black">
      <video
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden
      >
        <source src={LANDING_VIDEO} type="video/quicktime" />
      </video>

      {/* Light scrim so logo + title stay readable on the particle wave */}
      <div className="pointer-events-none absolute inset-0 bg-white/35" aria-hidden />

      <header className="relative z-10 flex items-center justify-end gap-3 px-5 py-5 sm:px-8 sm:py-6">
        <AppStoreBadge />
        <GooglePlayBadge />
        <Link
          href="/login"
          className="rounded-full bg-black px-6 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800"
        >
          Login
        </Link>
      </header>

      <main className="relative z-10 flex min-h-[calc(100vh-88px)] flex-col items-center justify-center px-6 pb-16">
        <BrandLogo size="landing" priority />
        <h1 className="font-trebuc mt-10 text-center text-4xl font-bold tracking-[0.32em] text-black sm:text-5xl">
          {BRAND_NAME.toUpperCase()}
        </h1>
      </main>
    </div>
  );
}

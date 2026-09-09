import Link from "next/link";
import { ChevronDown, Megaphone, Rocket, Shield, Sparkles } from "lucide-react";
import { BrandWordmark } from "@/components/brand/BrandWordmark";
import { LandingBackgroundVideo } from "@/components/home/LandingBackgroundVideo";
import { LandingSection } from "@/components/home/LandingSection";
import { AppStoreBadge, GooglePlayBadge } from "@/components/home/StoreBadges";

const FAN_FEATURES = [
  {
    icon: Rocket,
    title: "Premiere drops",
    body: "Follow Rap Dev artists and catch new coin launches the moment they go live.",
  },
  {
    icon: Megaphone,
    title: "Artist updates",
    body: "Announcements, streams, and beat drops — without living on crypto Twitter.",
  },
  {
    icon: Sparkles,
    title: "Practice first",
    body: "Try the demo terminal before you spend real SOL. Learn the flow at your pace.",
  },
] as const;

export function LandingHome() {
  return (
    <div className="landing-home relative bg-black text-white">
      <div className="fixed inset-0 z-0" aria-hidden>
        <LandingBackgroundVideo />
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/10 to-black/50" />
      </div>

      <header className="fixed right-0 top-0 z-30 flex items-center gap-3 px-5 py-5 sm:px-8 sm:py-6">
        <AppStoreBadge />
        <GooglePlayBadge />
        <Link
          href="/login"
          className="rounded-full bg-black/80 px-6 py-2.5 text-sm font-medium text-white backdrop-blur-sm transition hover:bg-zinc-900"
        >
          Login
        </Link>
      </header>

      <div className="relative z-10 h-dvh snap-y snap-mandatory overflow-y-auto scroll-smooth">
        <LandingSection id="hero" className="flex-col gap-10">
          <BrandWordmark
            tagline="Rap Dev"
            taglineItalic
            tone="dark"
            className="scale-125 sm:scale-150 [&_p:first-child]:!text-zinc-950 [&_p:last-child]:!text-zinc-700"
          />
          <a
            href="#discover"
            className="flex flex-col items-center gap-1 text-xs uppercase tracking-[0.2em] text-zinc-800/80 transition hover:text-zinc-950"
          >
            Scroll
            <ChevronDown className="h-5 w-5 animate-bounce" />
          </a>
        </LandingSection>

        <LandingSection id="discover">
          <div className="w-full max-w-3xl rounded-2xl border border-white/10 bg-black/45 p-8 backdrop-blur-md sm:p-10">
            <p className="font-trebuc text-xs uppercase tracking-[0.24em] text-zinc-400">
              For fans
            </p>
            <h2 className="font-trebuc mt-3 text-3xl text-zinc-50 sm:text-4xl">
              Stack rapper coins you actually care about
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
              GroundCover is a memecoin terminal built for mainstream fans — discover artists,
              follow drops, and trade on Solana without the degen noise.
            </p>
            <ul className="mt-8 space-y-5">
              {FAN_FEATURES.map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5">
                    <Icon className="h-5 w-5 text-zinc-200" />
                  </div>
                  <div>
                    <p className="font-trebuc text-sm text-zinc-100">{title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-zinc-500">{body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </LandingSection>

        <LandingSection id="start">
          <div className="flex w-full max-w-2xl flex-col items-center text-center">
            <div className="rounded-2xl border border-white/10 bg-black/45 p-8 backdrop-blur-md sm:p-12">
              <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/5">
                <Shield className="h-6 w-6 text-zinc-200" />
              </div>
              <p className="font-trebuc text-xs uppercase tracking-[0.24em] text-zinc-400">
                Rap Dev
              </p>
              <h2 className="font-trebuc mt-3 text-3xl text-zinc-50 sm:text-4xl">
                Launch. Premiere. Grow your audience.
              </h2>
              <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-zinc-400 sm:text-base">
                Artists get verified launches, premiere scheduling, and a profile fans can follow
                — all in one terminal.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href="/login"
                  className="inline-flex rounded-full bg-zinc-100 px-8 py-3 text-sm font-semibold text-black transition hover:bg-white"
                >
                  Get started
                </Link>
                <Link
                  href="/login"
                  className="inline-flex rounded-full border border-white/15 px-8 py-3 text-sm text-zinc-300 transition hover:border-white/30 hover:text-white"
                >
                  Sign in
                </Link>
              </div>
            </div>
            <p className="mt-8 text-xs text-zinc-600">
              Memecoins are risky — only spend what you&apos;re cool losing.
            </p>
          </div>
        </LandingSection>
      </div>
    </div>
  );
}

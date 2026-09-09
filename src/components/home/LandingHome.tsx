import Link from "next/link";
import { BrandWordmark } from "@/components/brand/BrandWordmark";
import { AppStoreBadge, GooglePlayBadge } from "@/components/home/StoreBadges";

const FEATURES = [
  {
    headline: "never miss a drop",
    line: "Follow Rap Dev artists.",
    detail: "Premiere alerts when new coins go live.",
  },
  {
    headline: "trade what you stack",
    line: "Buy and sell on Solana.",
    detail: "Fast swaps. Your Phantom wallet.",
  },
  {
    headline: "see what's moving",
    line: "Feed, market, leaderboard.",
    detail: "Find rappers before the timeline does.",
  },
  {
    headline: "practice first",
    line: "Demo mode is free.",
    detail: "Learn the terminal before real SOL.",
  },
  {
    headline: "for artists",
    line: "Launch. Premiere. Announce.",
    detail: "One profile fans can follow.",
  },
] as const;

export function LandingHome() {
  return (
    <div className="landing-home min-h-screen bg-[#0c0c0c] text-zinc-100">
      <header className="flex items-center justify-end gap-3 px-5 py-5 sm:px-8">
        <AppStoreBadge />
        <GooglePlayBadge />
        <Link
          href="/login"
          className="rounded-full border border-zinc-700 px-5 py-2 text-sm text-zinc-200 hover:border-zinc-500"
        >
          Login
        </Link>
      </header>

      <main className="mx-auto max-w-2xl px-6 pb-24 pt-8 sm:px-8">
        <section className="min-h-[70vh] flex flex-col justify-center border-b border-zinc-800 pb-20">
          <BrandWordmark tagline="Rap Dev" taglineItalic className="mb-10" />
          <h1 className="font-trebuc text-4xl leading-tight text-zinc-50 sm:text-5xl">
            where fans stack artists.
          </h1>
          <p className="mt-4 text-lg text-zinc-400">
            Rapper memecoins on Solana. One terminal.
          </p>
        </section>

        <section className="border-b border-zinc-800 py-20">
          <p className="text-sm uppercase tracking-widest text-zinc-500">
            the only fan-first rap terminal
          </p>
        </section>

        {FEATURES.map((feature) => (
          <section
            key={feature.headline}
            className="border-b border-zinc-800 py-16 sm:py-20"
          >
            <h2 className="font-trebuc text-2xl text-zinc-100 sm:text-3xl">
              {feature.headline}
            </h2>
            <p className="mt-3 text-lg text-zinc-300">{feature.line}</p>
            <p className="mt-2 text-sm text-zinc-500">{feature.detail}</p>
          </section>
        ))}

        <section className="py-20">
          <h2 className="font-trebuc text-2xl text-zinc-100 sm:text-3xl">
            a trading app for rap fans
          </h2>
          <p className="mt-3 text-lg text-zinc-400">
            Not degens. Not noise. Just artists you care about.
          </p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/login"
              className="inline-flex justify-center rounded-full bg-zinc-100 px-8 py-3 text-sm font-medium text-black hover:bg-white"
            >
              Get started
            </Link>
            <Link
              href="/login"
              className="inline-flex justify-center rounded-full border border-zinc-700 px-8 py-3 text-sm text-zinc-300 hover:border-zinc-500"
            >
              Sign in
            </Link>
          </div>
          <p className="mt-8 text-xs text-zinc-600">
            Memecoins are risky. Only spend what you&apos;re cool losing.
          </p>
        </section>
      </main>
    </div>
  );
}

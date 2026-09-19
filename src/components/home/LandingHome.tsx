import Link from "next/link";
import type { ReactNode } from "react";
import { BrandWordmark } from "@/components/brand/BrandWordmark";
import { AppStoreBadge, GooglePlayBadge } from "@/components/home/StoreBadges";

function LandingPage({
  children,
  className = "",
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`flex min-h-screen items-center border-b border-zinc-800/80 px-6 py-24 sm:px-8 ${className}`}
    >
      <div className="mx-auto w-full max-w-2xl">{children}</div>
    </section>
  );
}

function AccentDot({ className }: { className: string }) {
  return <span className={`mr-2 inline-block h-1.5 w-1.5 rounded-full ${className}`} />;
}

export function LandingHome() {
  return (
    <div className="landing-home bg-[#0c0c0c] text-zinc-100">
      <header className="fixed right-0 top-0 z-10 flex items-center gap-3 px-5 py-5 sm:px-8">
        <AppStoreBadge />
        <GooglePlayBadge />
        <Link
          href="/login"
          className="rounded-full border border-zinc-700 px-5 py-2 text-sm text-zinc-200 hover:border-zinc-500"
        >
          Login
        </Link>
      </header>

      <main>
        <LandingPage>
          <BrandWordmark tagline="Rap Dev" taglineItalic className="mb-10" />
          <h1 className="font-trebuc text-4xl leading-tight text-zinc-50 sm:text-5xl">
            where fans <span className="text-amber-400/90">stack</span> artists.
          </h1>
          <p className="mt-4 text-lg text-zinc-400">
            Rapper memecoins on Solana. One terminal.
          </p>
        </LandingPage>

        <LandingPage>
          <p className="text-sm uppercase tracking-widest text-zinc-500">
            <AccentDot className="bg-emerald-400/80" />
            the only fan-first rap terminal
          </p>
          <h2 className="font-trebuc mt-8 text-2xl text-zinc-100 sm:text-3xl">
            never miss a <span className="text-orange-400/90">drop</span>
          </h2>
          <p className="mt-3 text-lg text-zinc-300">Follow Rap Dev artists.</p>
          <p className="mt-2 text-sm text-zinc-500">
            <span className="text-orange-400/80">Premiere</span> alerts when new coins go live.
          </p>
        </LandingPage>

        <LandingPage>
          <h2 className="font-trebuc text-2xl text-zinc-100 sm:text-3xl">
            trade what you <span className="text-teal-400/90">stack</span>
          </h2>
          <p className="mt-3 text-lg text-zinc-300">
            Buy and sell on <span className="text-emerald-400/80">Solana</span>.
          </p>
          <p className="mt-2 text-sm text-zinc-500">Fast swaps. Your Phantom wallet.</p>

          <div className="mt-16 border-t border-zinc-800 pt-16">
            <h2 className="font-trebuc text-2xl text-zinc-100 sm:text-3xl">
              see what&apos;s <span className="text-sky-400/90">moving</span>
            </h2>
            <p className="mt-3 text-lg text-zinc-300">Feed, market, leaderboard.</p>
            <p className="mt-2 text-sm text-zinc-500">
              Find rappers before the timeline does.
            </p>
          </div>
        </LandingPage>

        <LandingPage>
          <h2 className="font-trebuc text-2xl text-zinc-100 sm:text-3xl">
            <span className="text-cyan-400/90">practice</span> first
          </h2>
          <p className="mt-3 text-lg text-zinc-300">Demo mode is free.</p>
          <p className="mt-2 text-sm text-zinc-500">
            Learn the terminal before real SOL.
          </p>

          <div className="mt-16 border-t border-zinc-800 pt-16">
            <h2 className="font-trebuc text-2xl text-zinc-100 sm:text-3xl">
              for <span className="text-pink-400/90">artists</span>
            </h2>
            <p className="mt-3 text-lg text-zinc-300">Launch. Premiere. Announce.</p>
            <p className="mt-2 text-sm text-zinc-500">One profile fans can follow.</p>
          </div>
        </LandingPage>

        <LandingPage className="min-h-screen">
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
            Memecoins are risky. Only spend what you&apos;re cool losing.{" "}
            <Link href="/pitch" className="text-zinc-500 hover:text-zinc-400">
              Pitch
            </Link>
          </p>
        </LandingPage>
      </main>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { BRAND_NAME } from "@/lib/constants";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Privacy Policy",
  description: `How ${BRAND_NAME} collects, uses, and stores your data.`,
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 text-zinc-300">
      <p className="mb-6 text-sm text-zinc-500">
        Last updated: September 6, 2026
      </p>

      <h1 className="mb-4 text-3xl font-semibold text-zinc-100">Privacy Policy</h1>
      <p className="mb-8 text-sm leading-relaxed text-zinc-400">
        {BRAND_NAME} (&quot;we&quot;, &quot;us&quot;) runs a rapper memecoin terminal on Solana.
        This policy explains what we collect when you use our website and companion app, and how we
        use it.
      </p>

      <section className="mb-8 space-y-3">
        <h2 className="text-lg font-medium text-zinc-100">What we collect</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-zinc-400">
          <li>
            <strong className="text-zinc-300">Account info</strong> — email, display name, and
            profile photo when you sign in with Google or email.
          </li>
          <li>
            <strong className="text-zinc-300">Profile you add</strong> — username, bio, social
            links, banner image, and optional Spotify artist link for Rap Dev verification.
          </li>
          <li>
            <strong className="text-zinc-300">Wallet address</strong> — if you connect a Solana
            wallet or save one in settings.
          </li>
          <li>
            <strong className="text-zinc-300">Usage data</strong> — pages you visit, launches you
            register, trades you initiate through our swap UI, and basic device/browser info in
            server logs.
          </li>
          <li>
            <strong className="text-zinc-300">Cookies</strong> — session cookies to keep you signed
            in, plus optional staging-access cookies on preview deployments.
          </li>
        </ul>
      </section>

      <section className="mb-8 space-y-3">
        <h2 className="text-lg font-medium text-zinc-100">How we use it</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-zinc-400">
          <li>Authenticate you and operate your account.</li>
          <li>Run launches, vault, market, and admin approval flows.</li>
          <li>Verify Rap Dev requests (including public Spotify artist stats you submit).</li>
          <li>Execute swap quotes through server-side APIs (Jupiter and Solana RPC).</li>
          <li>Protect the service (rate limits, staging locks, abuse prevention).</li>
        </ul>
      </section>

      <section className="mb-8 space-y-3">
        <h2 className="text-lg font-medium text-zinc-100">Where data is stored</h2>
        <p className="text-sm leading-relaxed text-zinc-400">
          Account and launch records are stored in our database (Supabase, US-hosted Postgres).
          Session secrets and API keys stay on our servers (Vercel) and are never exposed to the
          browser. On-chain activity (token balances, swaps) is public on the Solana blockchain and
          not controlled by us.
        </p>
      </section>

      <section className="mb-8 space-y-3">
        <h2 className="text-lg font-medium text-zinc-100">Third parties</h2>
        <p className="text-sm leading-relaxed text-zinc-400">
          We use service providers that process data on our behalf, including Google (sign-in),
          Vercel (hosting), Supabase (database), Resend (email, if enabled), Jupiter (swap routing),
          Solana RPC providers, InsightX (holder clusters, if enabled), and Spotify (optional artist
          metadata lookup). Each has its own privacy policy.
        </p>
      </section>

      <section className="mb-8 space-y-3">
        <h2 className="text-lg font-medium text-zinc-100">Your choices</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-zinc-400">
          <li>Sign out at any time to end your session.</li>
          <li>Edit or remove profile fields in Settings.</li>
          <li>
            Request account or data deletion by contacting us (see below). We will delete server-side
            profile data; we cannot delete public blockchain records.
          </li>
        </ul>
      </section>

      <section className="mb-8 space-y-3">
        <h2 className="text-lg font-medium text-zinc-100">Risk disclaimer</h2>
        <p className="text-sm leading-relaxed text-zinc-400">
          {BRAND_NAME} is not a broker, exchange, or investment adviser. Memecoins are highly
          speculative and you can lose all funds. Nothing on this site is financial advice.
        </p>
      </section>

      <section className="mb-8 space-y-3">
        <h2 className="text-lg font-medium text-zinc-100">Contact</h2>
        <p className="text-sm leading-relaxed text-zinc-400">
          Questions about this policy or your data: use the support contact listed in the App Store
          or email the address shown in your Google OAuth consent screen for this app.
        </p>
      </section>

      <Link href="/login" className="text-sm text-violet-400 hover:text-violet-300">
        ← Back to sign in
      </Link>
    </main>
  );
}

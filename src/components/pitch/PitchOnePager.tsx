import type { ReactNode } from "react";
import Link from "next/link";
import { PitchAudienceBlock } from "@/components/pitch/PitchAudienceBlock";
import { BRAND_NAME } from "@/lib/constants";
import {
  AUDIENCE_MIX_COHORT_LABELS,
  FOMO_PUBLIC_BENCHMARK,
  getAudienceMix,
} from "@/lib/audience/personas";

export function PitchOnePager() {
  const gcTarget = getAudienceMix("groundcover_visitors");
  const fomoTape = getAudienceMix("fomo_memecoin_tape");

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 pb-24 text-zinc-300">
      <p className="mb-2 text-xs uppercase tracking-wide text-zinc-600">Investor / creator brief</p>
      <h1 className="mb-3 text-3xl font-semibold text-zinc-100">{BRAND_NAME} pitch</h1>
      <p className="mb-8 text-sm leading-relaxed text-zinc-400">
        Official fan coin page for creators — not Pump.fun for degens. Not legal or investment advice.
      </p>

      <Section title="One sentence">
        <p className="text-base leading-relaxed text-zinc-200">
          <strong className="font-medium text-zinc-100">{BRAND_NAME}</strong> is the verified home
          for a creator&apos;s one coin: trust panel, fan caps, premiere, practice mode, and Stack
          Exchange later — fans stack merch-sized; most people watch.
        </p>
      </Section>

      <Section title="What we are / aren't">
        <div className="overflow-hidden rounded-lg border border-zinc-800 text-sm">
          <table className="w-full">
            <tbody>
              <CompareRow we="Official launch + fan page" not="Anonymous memecoin roulette" />
              <CompareRow we="Trust panel + launch rules" not="Stealth insider mints" />
              <CompareRow we="Fan-first UX + practice /demo" not="Pro degen terminal first" />
              <CompareRow we="Creator fees + SaaS + Stack Exchange" not="Betting on token price" />
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Audience — Fomo benchmark vs us">
        <p className="mb-4 text-sm leading-relaxed text-zinc-400">
          Social apps like Fomo disclose reach, not a normie vs degen split. Public anchors (
          {FOMO_PUBLIC_BENCHMARK.asOfLabel}):{" "}
          <strong className="text-zinc-300">
            {FOMO_PUBLIC_BENCHMARK.usersRegistered.toLocaleString()} signups
          </strong>
          , ~{(FOMO_PUBLIC_BENCHMARK.everTradedRatio * 100).toFixed(0)}% ever traded,{" "}
          <strong className="text-zinc-300">
            {FOMO_PUBLIC_BENCHMARK.firstTimeCryptoBuyers.toLocaleString()}
          </strong>{" "}
          first-time crypto buyers (~11% of signups). They do not publish experienced memecoin-trader
          %.
        </p>

        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <MixCard
            title={AUDIENCE_MIX_COHORT_LABELS.fomo_memecoin_tape}
            note="Inferred — who hits buy on shitcoins"
            segments={fomoTape}
          />
          <MixCard
            title={AUDIENCE_MIX_COHORT_LABELS.groundcover_visitors}
            note="Target — official creator link"
            segments={gcTarget}
          />
        </div>

        <PitchAudienceBlock />

        <p className="mt-4 text-sm text-zinc-500">
          <Link href="/demo" className="text-sky-400 hover:text-sky-300">
            Open /demo
          </Link>{" "}
          for live simulated tape mix and charts.
        </p>
      </Section>

      <Section title="How we make money">
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-zinc-400">
          <li>SOL + flat fee at launch (main vs standard tier)</li>
          <li>Onboarding / verification and creator SaaS</li>
          <li>Stack Exchange fee on collector resales (after launch week)</li>
          <li>Small Jupiter platform fee on swaps — gravy, not the engine</li>
        </ul>
        <p className="mt-3 text-sm text-zinc-500">
          We take <strong className="text-zinc-400">0% token supply</strong>. Revenue does not require
          every viewer to ape.
        </p>
      </Section>

      <Section title="Stage & ask">
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-zinc-400">
          <li>Live: launch wizard, fan guardrails, trust panel, hoarding, demo + premiere</li>
          <li>Next: 1–2 controlled main launches — holder spread, return visits</li>
          <li>Ask: legal consult complete · cap 2–3 main drops/month · measure stacks, not vanity clicks</li>
        </ul>
      </Section>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/demo"
          className="rounded-lg bg-sky-500/20 px-4 py-2.5 text-sm font-medium text-sky-100 ring-1 ring-sky-500/30 hover:bg-sky-500/30"
        >
          Try practice / demo
        </Link>
        <Link
          href="/login"
          className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm text-zinc-300 hover:border-zinc-500"
        >
          Sign in
        </Link>
      </div>

      <p className="mt-8 text-xs text-zinc-600">
        Full doc copy in repo: <code className="text-zinc-500">docs/PITCH.md</code>,{" "}
        <code className="text-zinc-500">docs/AUDIENCE-PERSONAS.md</code>
      </p>
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="mb-3 text-lg font-medium text-zinc-100">{title}</h2>
      {children}
    </section>
  );
}

function CompareRow({ we, not }: { we: string; not: string }) {
  return (
    <tr className="border-t border-zinc-800 first:border-t-0">
      <td className="w-1/2 px-3 py-2.5 text-emerald-400/90">{we}</td>
      <td className="w-1/2 px-3 py-2.5 text-zinc-500">{not}</td>
    </tr>
  );
}

function MixCard({
  title,
  note,
  segments,
}: {
  title: string;
  note: string;
  segments: { personaId: string; pct: number }[];
}) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-3">
      <p className="text-xs font-medium text-zinc-200">{title}</p>
      <p className="mb-2 text-[10px] text-zinc-600">{note}</p>
      <ul className="space-y-1 text-[11px] text-zinc-400">
        {segments.map((s) => (
          <li key={s.personaId} className="flex justify-between font-mono">
            <span className="truncate text-zinc-500">{s.personaId.replace(/_/g, " ")}</span>
            <span>{s.pct}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

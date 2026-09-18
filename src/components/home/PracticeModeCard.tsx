import Link from "next/link";
import { Sparkles } from "lucide-react";

export function PracticeModeCard() {
  return (
    <div className="mx-4 mb-3 rounded-xl border border-sky-500/25 bg-gradient-to-br from-sky-500/10 via-[#181818] to-zinc-800/40 p-4 lg:mx-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-sky-500/15 p-2 text-sky-300">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-zinc-100">New here? Try practice first</p>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-zinc-500">
              Fake money, real vibes — see a red day and who&apos;s on the tape (fans vs degens) without
              risking SOL. Built for normie fans, not Fomo-style trench defaults.
            </p>
          </div>
        </div>
        <Link
          href="/demo"
          className="inline-flex shrink-0 items-center justify-center rounded-lg bg-sky-500/20 px-4 py-2.5 text-sm font-semibold text-sky-100 ring-1 ring-sky-500/30 transition hover:bg-sky-500/30"
        >
          Open practice mode
        </Link>
      </div>
    </div>
  );
}

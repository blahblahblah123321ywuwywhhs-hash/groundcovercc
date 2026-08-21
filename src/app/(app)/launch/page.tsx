import type { Metadata } from "next";
import { LaunchQuickStart } from "@/components/launch/LaunchQuickStart";
import { RecommendedSettingsSummary } from "@/components/launch/RecommendedSettingsSummary";
import { LaunchWizard } from "@/components/launch/LaunchWizard";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Launch a Token",
  description: "Rap Dev launch wizard — recommended fan-safe settings or advanced controls.",
  path: "/launch",
  index: false,
});

export default function LaunchPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-zinc-100">Launch your coin</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Use <span className="text-violet-300">Recommended</span> if you are not sure — GroundCover
          sets the safety rules. You keep ownership; fans see the trust panel.
        </p>
      </div>

      <LaunchQuickStart />

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <LaunchWizard />
        <aside className="space-y-4">
          <RecommendedSettingsSummary />
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-xs leading-relaxed text-amber-100/90">
            <p className="font-medium text-amber-100">Before you start</p>
            <ul className="mt-2 list-inside list-disc space-y-1 text-amber-100/80">
              <li>Connect the wallet that should own the coin</li>
              <li>Have SOL for fees + liquidity (5+ recommended)</li>
              <li>One live coin at a time — retire or sunset before a relaunch</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import { LaunchOwnershipGuide } from "@/components/launch/LaunchOwnershipGuide";
import { SafeguardChecklist } from "@/components/launch/SafeguardBadges";
import { LaunchWizard } from "@/components/launch/LaunchWizard";
import { ARTIST_ALLOCATION_MAX_PCT, LAUNCH_DEFAULTS } from "@/lib/launch/constants";
import { buildSafeguards, defaultLaunchConfig } from "@/lib/launch/types";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Launch a Token",
  description: "Rap Dev launch wizard with artist safeguards, vesting, and fair community allocation.",
  path: "/launch",
  index: false,
});

export default function LaunchPage() {
  const config = defaultLaunchConfig();
  const safeguards = buildSafeguards(config);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-zinc-100">Launch a Token</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Artist-owned launches with fixed supply, locked artist tokens, and fan-first safeguards.
        </p>
      </div>

      <LaunchOwnershipGuide />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <LaunchWizard />
        <aside className="space-y-4">
          <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4">
            <h2 className="mb-3 text-sm font-semibold text-zinc-100">Launch Safeguards</h2>
            <SafeguardChecklist safeguards={safeguards} />
          </div>
          <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4 text-xs leading-relaxed text-zinc-500">
            <p className="mb-2 font-medium text-zinc-400">Default parameters</p>
            <ul className="space-y-1">
              <li>Fixed supply: {LAUNCH_DEFAULTS.totalSupply.toLocaleString()} (non-mintable)</li>
              <li>Artist allocation: {LAUNCH_DEFAULTS.devAllocationPct}% (max {ARTIST_ALLOCATION_MAX_PCT}%)</li>
              <li>Artist token lock: {LAUNCH_DEFAULTS.vestingCliffDays}d cliff / {LAUNCH_DEFAULTS.vestingDurationDays}d total</li>
              <li>Min liquidity: {LAUNCH_DEFAULTS.minLiquiditySol} SOL</li>
              <li>Max wallet: {LAUNCH_DEFAULTS.maxWalletPct}% for {LAUNCH_DEFAULTS.launchPeriodHours}h</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

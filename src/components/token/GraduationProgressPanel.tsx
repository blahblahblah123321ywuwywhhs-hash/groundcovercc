"use client";

import { CheckCircle2, Sparkles } from "lucide-react";
import type { GraduationProgressSnapshot } from "@/lib/launch/graduation";
import { cn } from "@/lib/utils";

interface GraduationProgressPanelProps {
  progress: GraduationProgressSnapshot;
  symbol: string;
}

function GateRow({ gate }: { gate: GraduationProgressSnapshot["gates"]["age"] }) {
  const percent = Math.min(100, Math.round((gate.current / Math.max(gate.required, 1)) * 100));

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-zinc-400">{gate.label}</span>
        <span className={cn("font-mono", gate.met ? "text-violet-300" : "text-zinc-500")}>
          {gate.current.toLocaleString()} / {gate.required.toLocaleString()}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
        <div
          className={cn(
            "h-full rounded-full transition-all",
            gate.met ? "bg-violet-400" : "bg-violet-500/50",
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export function GraduationProgressPanel({ progress, symbol }: GraduationProgressPanelProps) {
  if (progress.tier === "genesis_antique") {
    return (
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5">
        <div className="flex items-start gap-3">
          <Sparkles className="mt-1 h-5 w-5 text-amber-300" />
          <div>
            <h2 className="text-lg font-semibold text-amber-100">Genesis antique</h2>
            <p className="mt-2 text-sm text-amber-100/70">
              {symbol} left the live market. Chart and reference price are frozen — collector trades
              happen on Stack Exchange below.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (progress.graduated) {
    const birthday = progress.birthdayFeeShare;
    return (
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/5 p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-violet-500/15 p-3 text-violet-300">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-zinc-100">DrakeCoin tier</h2>
              <span className="rounded-full bg-violet-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-200">
                Graduated
              </span>
            </div>
            {birthday.active ? (
              <p className="mt-2 text-sm text-zinc-400">
                <span className="text-amber-200">Birthday present active:</span> for{" "}
                {birthday.daysRemaining} more day{birthday.daysRemaining === 1 ? "" : "s"},{" "}
                {birthday.artistSharePct}% of GroundCover&apos;s platform fee on {symbol} trades
                goes to the artist ({birthday.platformSharePct}% stays with the platform). After
                that, fees return to 100% GroundCover — fan swap fee stays the same.
              </p>
            ) : (
              <p className="mt-2 text-sm text-zinc-400">
                {symbol} graduated. The 90-day birthday fee share ended — platform fees on this
                coin are 100% GroundCover again. Artist allocation on the coin is unchanged.
              </p>
            )}
            <p className="mt-2 text-sm text-zinc-500">
              Perk unlocked: <span className="text-violet-300">full Stack Exchange</span> — up to 5
              collector listings with a wider RAP band. Pool trading stays open.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-5">
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-violet-500/20 bg-violet-500/5 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-violet-300">
            Stack lane
          </p>
          <p className="mt-1 text-xs leading-relaxed text-zinc-400">
            Week 1: pool only. After day 7: basic Stack Exchange. Graduate → full collector listings.
          </p>
        </div>
        <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-300">
            Chart lane
          </p>
          <p className="mt-1 text-xs leading-relaxed text-zinc-400">
            Holders, liquidity, volume, and a {progress.gates.streak.required}-day streak unlock
            DrakeCoin tier — same coin, more trust + full Stack Exchange.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-zinc-100">Path to DrakeCoin</h2>
            <span className="rounded-full border border-purple-900/30 bg-zinc-900/60 px-2.5 py-0.5 text-[10px] uppercase tracking-wide text-zinc-400">
              {progress.trackLabel} track
            </span>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-zinc-500">
            Underground artists: 60 days · 500 holders. Mainstream (500k+ Spotify listeners): 90 days
            · 1,000 holders. All gates must hold for {progress.gates.streak.required} days straight.
            After launch week: basic Stack Exchange. Graduate for full collector lane.
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-wide text-zinc-500">Overall</p>
          <p className="font-mono text-2xl text-violet-300">{progress.overallPercent}%</p>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        <GateRow gate={progress.gates.age} />
        <GateRow gate={progress.gates.holders} />
        <GateRow gate={progress.gates.liquidity} />
        <GateRow gate={progress.gates.volume} />
        <GateRow gate={progress.gates.streak} />
      </div>

      <div
        className={cn(
          "mt-4 flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs",
          progress.gates.lpLock.met
            ? "border-violet-500/20 bg-violet-500/5 text-zinc-400"
            : "border-amber-500/20 bg-amber-500/5 text-amber-100/80",
        )}
      >
        {progress.gates.lpLock.met ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" />
        ) : null}
        <span>{progress.gates.lpLock.met ? progress.gates.lpLock.label : "LP lock still pending"}</span>
      </div>
    </div>
  );
}

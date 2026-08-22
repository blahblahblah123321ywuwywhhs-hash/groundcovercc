import { AlertTriangle, CheckCircle2, Clock3, ShieldCheck, UserRound } from "lucide-react";
import Link from "next/link";
import type { TrustReport } from "@/lib/launch/trust";
import { cn } from "@/lib/utils";

interface TokenTrustPanelProps {
  trust: TrustReport;
  compact?: boolean;
}

const levelStyles = {
  verified: {
    border: "border-violet-500/30",
    bg: "bg-violet-500/5",
    icon: ShieldCheck,
    iconClass: "text-violet-300",
    badge: "bg-violet-500/15 text-violet-200",
  },
  caution: {
    border: "border-amber-500/30",
    bg: "bg-amber-500/5",
    icon: Clock3,
    iconClass: "text-amber-300",
    badge: "bg-amber-500/15 text-amber-200",
  },
  unverified: {
    border: "border-rose-500/30",
    bg: "bg-rose-500/5",
    icon: AlertTriangle,
    iconClass: "text-rose-300",
    badge: "bg-rose-500/15 text-rose-200",
  },
} as const;

const statusIcon = {
  pass: CheckCircle2,
  pending: Clock3,
  warn: AlertTriangle,
  fail: AlertTriangle,
} as const;

const statusClass = {
  pass: "text-violet-300",
  pending: "text-amber-300",
  warn: "text-amber-300",
  fail: "text-rose-300",
} as const;

export function TokenTrustPanel({ trust, compact = false }: TokenTrustPanelProps) {
  const styles = levelStyles[trust.level];
  const Icon = styles.icon;
  const checks = compact ? trust.checks.filter((check) => check.status === "pass").slice(0, 3) : trust.checks;

  return (
    <div className={cn("rounded-xl border p-5", styles.border, styles.bg)}>
      <div className="flex items-start gap-4">
        <div className={cn("mt-0.5 rounded-xl bg-zinc-900/60 p-3", styles.iconClass)}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-zinc-100">
              {compact ? "Safety check" : trust.headline}
            </h2>
            <span className={cn("rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide", styles.badge)}>
              {trust.level}
            </span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">{trust.summary}</p>
          {!compact && (
            <p className="mt-3 rounded-lg border border-purple-900/20 bg-zinc-900/40 px-3 py-2 text-xs leading-relaxed text-zinc-500">
              {trust.ownershipNote}
            </p>
          )}
          {compact && (
            <Link
              href="/settings#dictionary"
              className="mt-3 inline-flex text-xs text-violet-400 hover:underline"
            >
              What does this mean?
            </Link>
          )}
        </div>
      </div>

      {!compact && trust.launchPartner && (
        <div className="mt-5 rounded-xl border border-purple-900/25 bg-zinc-900/40 p-4">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-violet-500/10 p-2 text-violet-300">
              <UserRound className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-zinc-100">Launch partner</h3>
                <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] uppercase tracking-wide text-zinc-400">
                  Advisory only
                </span>
              </div>
              <p className="mt-1 text-sm text-zinc-300">{trust.launchPartner.displayName}</p>
              <p className="mt-2 font-mono text-xs text-zinc-500">
                Wallet: {trust.launchPartner.walletShort}
              </p>
              <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-zinc-500">
                <li>
                  Allocation: {trust.launchPartner.allocationPct}% (
                  {trust.launchPartner.allocationTokens.toLocaleString()} tokens) ·{" "}
                  {trust.launchPartner.vestingLabel}
                </li>
                <li>No mint authority, freeze authority, or liquidity control</li>
                <li>Helps with launch strategy — not a hidden dev wallet</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      <ul className="mt-5 space-y-2">
        {checks.map((check) => {
          const CheckIcon = statusIcon[check.status];
          return (
            <li
              key={check.label}
              className="flex items-start gap-3 rounded-lg border border-purple-900/15 bg-zinc-900/30 px-3 py-2.5"
            >
              <CheckIcon className={cn("mt-0.5 h-4 w-4 shrink-0", statusClass[check.status])} />
              <div>
                <p className="text-sm font-medium text-zinc-200">{check.label}</p>
                <p className="text-xs leading-relaxed text-zinc-500">{check.detail}</p>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-4 text-[11px] leading-relaxed text-zinc-600">
        Memecoins are speculative. This is not investment advice. Only spend what you can afford to lose.
      </p>
    </div>
  );
}

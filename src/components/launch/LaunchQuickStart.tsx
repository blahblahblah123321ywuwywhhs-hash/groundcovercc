import { RECOMMENDED_LAUNCH_STEPS } from "@/lib/launch/recommended-settings";

export function LaunchQuickStart() {
  return (
    <div className="rounded-xl border border-violet-500/25 bg-violet-500/5 p-5">
      <h2 className="text-sm font-semibold text-violet-100">How to launch (4 steps)</h2>
      <p className="mt-1 text-xs text-violet-200/70">
        No crypto jargon required — use <span className="font-medium text-violet-100">Recommended</span>{" "}
        and we handle the safety settings.
      </p>
      <ol className="mt-4 space-y-3">
        {RECOMMENDED_LAUNCH_STEPS.map(({ step, title, body }) => (
          <li key={step} className="flex gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-violet-500/20 text-xs font-bold text-violet-200">
              {step}
            </span>
            <div>
              <p className="text-sm font-medium text-zinc-100">{title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-zinc-500">{body}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

import { RECOMMENDED_LAUNCH_STEPS } from "@/lib/launch/recommended-settings";

export function LaunchQuickStart() {
  return (
    <div className="rounded-xl border border-zinc-600/40 bg-zinc-800/40 p-5">
      <h2 className="text-sm font-semibold text-zinc-100">How to launch (4 steps)</h2>
      <p className="mt-1 text-xs text-zinc-200/70">
        No crypto jargon required — use <span className="font-medium text-zinc-100">Recommended</span>{" "}
        and we handle the safety settings.
      </p>
      <ol className="mt-4 space-y-3">
        {RECOMMENDED_LAUNCH_STEPS.map(({ step, title, body }) => (
          <li key={step} className="flex gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-700/40 text-xs font-bold text-zinc-200">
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

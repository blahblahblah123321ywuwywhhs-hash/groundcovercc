"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { Loader2, RotateCcw, Sparkles } from "lucide-react";
import { canRetireLaunch, canStartEraIiSunset, resolveLifecycleStatus } from "@/lib/launch/lifecycle";
import type { RegisteredLaunch } from "@/lib/launch/types";

interface LaunchLifecyclePanelProps {
  launch: RegisteredLaunch;
}

export function LaunchLifecyclePanel({ launch }: LaunchLifecyclePanelProps) {
  const { data: session } = useSession();
  const [loading, setLoading] = useState<"retire" | "start_era_ii" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isOwner = session?.user?.id === launch.ownerUserId;
  const status = resolveLifecycleStatus(launch);

  if (!isOwner || status !== "live") return null;

  const retireCheck = canRetireLaunch(launch);
  const eraCheck = canStartEraIiSunset(launch);

  const runAction = async (action: "retire" | "start_era_ii") => {
    setLoading(action);
    setMessage(null);
    setError(null);
    try {
      const response = await fetch("/api/launch/lifecycle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: action === "retire" ? "retire" : "start_era_ii", mint: launch.mint }),
      });
      const json = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) throw new Error(json.error ?? "Action failed");
      setMessage(json.message ?? "Done.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-5">
      <h2 className="text-sm font-semibold text-zinc-100">Artist lifecycle</h2>
      <p className="mt-1 text-xs text-zinc-500">
        One live coin at a time. Retire a dead launch or sunset graduated Genesis before Era II.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {retireCheck.ok && (
          <button
            type="button"
            onClick={() => runAction("retire")}
            disabled={loading !== null}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-3 py-2 text-xs text-zinc-200 hover:bg-zinc-800 disabled:opacity-60"
          >
            {loading === "retire" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
            Retire &amp; relaunch later
          </button>
        )}
        {eraCheck.ok && (
          <button
            type="button"
            onClick={() => runAction("start_era_ii")}
            disabled={loading !== null}
            className="inline-flex items-center gap-2 rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-2 text-xs text-violet-200 hover:bg-violet-500/20 disabled:opacity-60"
          >
            {loading === "start_era_ii" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            Start Era II sunset
          </button>
        )}
      </div>

      {message && <p className="mt-3 text-xs text-emerald-300">{message}</p>}
      {error && <p className="mt-3 text-xs text-rose-300">{error}</p>}
      {!retireCheck.ok && !eraCheck.ok && (
        <p className="mt-3 text-xs text-zinc-600">
          {launch.graduatedAt
            ? "Graduated coin — use Era II sunset when you are ready for a new live era."
            : "Live coin — retire here if this launch is done before launching again."}
        </p>
      )}
    </div>
  );
}

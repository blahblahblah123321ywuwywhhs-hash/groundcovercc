"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { BRAND_NAME } from "@/lib/constants";

function StagingAccessForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/staging/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(json.error ?? "Invalid password.");
        return;
      }

      const next = searchParams.get("from") || "/market";
      router.replace(next.startsWith("/") ? next : "/market");
      router.refresh();
    } catch {
      setError("Could not verify staging access.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#030305] px-4">
      <div className="w-full max-w-sm rounded-2xl border border-purple-900/30 bg-[#08080d] p-6 text-center shadow-2xl shadow-black/40">
        <BrandLogo size="login" variant="web" priority className="mx-auto mb-4" />
        <h1 className="text-xl font-semibold text-zinc-100">{BRAND_NAME} staging</h1>
        <p className="mt-2 text-sm text-zinc-500">
          This preview environment is private. Enter the staging password to continue.
        </p>

        <form onSubmit={onSubmit} className="mt-6 space-y-3 text-left">
          <label className="block text-xs text-zinc-400" htmlFor="staging-password">
            Staging password
          </label>
          <input
            id="staging-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            className="w-full rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2.5 text-sm text-zinc-100 outline-none focus:border-violet-500/50"
          />
          {error && <p className="text-sm text-rose-400">{error}</p>}
          <button
            type="submit"
            disabled={busy || password.length < 1}
            className="w-full rounded-lg bg-violet-500 py-2.5 text-sm font-semibold text-black transition hover:bg-violet-400 disabled:opacity-50"
          >
            {busy ? "Checking…" : "Unlock staging"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function StagingAccessPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#030305]" />}>
      <StagingAccessForm />
    </Suspense>
  );
}

"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { BRAND_NAME } from "@/lib/constants";

export default function PeoplePreviewAccessPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const from = searchParams.get("from") || "/people";

  const unlock = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/people-preview/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(json.error ?? "Invalid password.");
        return;
      }

      router.replace(from);
      router.refresh();
    } catch {
      setError("Could not verify preview access.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-purple-900/30 bg-[#0a0a0f] p-8 shadow-2xl shadow-black/40">
        <p className="text-xs uppercase tracking-wide text-zinc-500">{BRAND_NAME} · hidden preview</p>
        <h1 className="mt-2 text-xl font-semibold text-zinc-100">People preview</h1>
        <p className="mt-2 text-sm text-zinc-400">
          Artists, celebrities, and meme-famous profiles — not linked in the app yet. Enter the
          preview password to continue.
        </p>

        <form onSubmit={unlock} className="mt-6 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs text-zinc-500">Preview password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              className="w-full rounded-xl border border-purple-900/30 bg-zinc-900/60 px-3 py-3 text-sm text-zinc-100 outline-none focus:border-violet-500/40"
            />
          </label>

          {error && <p className="text-sm text-rose-300">{error}</p>}

          <button
            type="submit"
            disabled={busy || password.length < 1}
            className="w-full rounded-xl bg-violet-500 px-4 py-3 text-sm font-semibold text-black transition hover:bg-violet-400 disabled:opacity-60"
          >
            {busy ? "Checking…" : "Unlock preview"}
          </button>
        </form>

        <Link href="/market" className="mt-4 inline-block text-xs text-zinc-500 hover:text-zinc-300">
          Back to market
        </Link>
      </div>
    </div>
  );
}

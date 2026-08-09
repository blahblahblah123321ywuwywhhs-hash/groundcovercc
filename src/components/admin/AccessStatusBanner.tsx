"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface AccessInfo {
  email: string | null;
  sessionEmail?: string | null;
  registryEmail?: string | null;
  isAdmin: boolean;
  rapDevApproved: boolean;
  adminEmailsConfigured: number;
  hint?: string | null;
}

export function AccessStatusBanner() {
  const [access, setAccess] = useState<AccessInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/me/access")
      .then(async (response) => {
        const json = (await response.json()) as AccessInfo & { error?: string };
        if (!response.ok) throw new Error(json.error ?? "Could not load access info.");
        setAccess(json);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Could not load access info.");
      });
  }, []);

  if (error) {
    return (
      <div className="mt-4 rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
        {error}
      </div>
    );
  }

  if (!access) return null;

  return (
    <div className="mt-4 rounded-lg border border-purple-900/30 bg-zinc-900/40 px-4 py-3 text-left text-xs text-zinc-400">
      <p className="font-medium text-zinc-300">Account access</p>
      <p className="mt-1">Email detected: {access.email ?? "none"}</p>
      {access.sessionEmail && access.sessionEmail !== access.email && (
        <p>Session email: {access.sessionEmail}</p>
      )}
      {access.registryEmail && access.registryEmail !== access.email && (
        <p>Registry email: {access.registryEmail}</p>
      )}
      <p>Admin: {access.isAdmin ? "yes" : "no"}</p>
      <p>Rap Dev: {access.rapDevApproved ? "yes" : "no"}</p>
      <p>ADMIN_EMAILS configured on server: {access.adminEmailsConfigured}</p>

      {access.hint && (
        <p className="mt-2 text-amber-300">{access.hint}</p>
      )}

      {access.isAdmin && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            href="/admin"
            className="rounded-md border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 text-violet-200 hover:bg-violet-500/20"
          >
            Open Admin
          </Link>
          <Link
            href="/launch"
            className="rounded-md border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 text-violet-200 hover:bg-violet-200/20"
          >
            Open Launch
          </Link>
        </div>
      )}
    </div>
  );
}

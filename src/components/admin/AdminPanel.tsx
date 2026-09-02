"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Loader2, RefreshCw, XCircle } from "lucide-react";
import type { PlatformUser } from "@/lib/users/types";
import { formatCompactNumber } from "@/lib/format";

export function AdminPanel() {
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingOnly, setPendingOnly] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = pendingOnly ? "?status=pending" : "";
      const response = await fetch(`/api/admin/users${params}`);
      const json = (await response.json()) as { users?: PlatformUser[]; error?: string };
      if (!response.ok) {
        throw new Error(json.error ?? "Could not load users.");
      }
      setUsers(json.users ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load users.");
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [pendingOnly]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const updateStatus = async (
    userId: string,
    rapDevStatus: PlatformUser["rapDevStatus"],
    refreshSpotify = false,
  ) => {
    setBusyId(userId);
    setError(null);

    try {
      const response = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, rapDevStatus, refreshSpotify }),
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(json.error ?? "Update failed.");
      }
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-zinc-100">Admin</h1>
          <p className="text-sm text-zinc-500">
            Approve Rap Dev requests and review Spotify monthly listeners.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPendingOnly((value) => !value)}
            className="rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2 text-sm text-zinc-300 transition hover:border-violet-500/40"
          >
            {pendingOnly ? "Show all users" : "Show pending only"}
          </button>
          <button
            type="button"
            onClick={loadUsers}
            className="inline-flex items-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2 text-sm text-zinc-300 transition hover:border-violet-500/40"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16 text-zinc-500">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : users.length === 0 ? (
        <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] px-4 py-10 text-center text-sm text-zinc-500">
          No users to review.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-purple-900/25 bg-[#0a0a0f]">
          <table className="min-w-full text-sm">
            <thead className="border-b border-purple-900/25 bg-zinc-900/40 text-left text-xs font-medium text-zinc-500">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Profile / portfolio</th>
                <th className="px-4 py-3">Listeners</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b border-purple-900/15 last:border-b-0">
                  <td className="px-4 py-4">
                    <div className="font-medium text-zinc-100">{user.name ?? "Unknown"}</div>
                    <div className="text-xs text-zinc-500">{user.email}</div>
                  </td>
                  <td className="px-4 py-4 capitalize text-zinc-300">
                    {user.creatorRole ?? "—"}
                  </td>
                  <td className="px-4 py-4">
                    {user.creatorRole === "producer" && user.producerPortfolioUrl ? (
                      <a
                        href={user.producerPortfolioUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-violet-300 hover:text-violet-200"
                      >
                        Open portfolio
                      </a>
                    ) : user.spotifyArtistName ? (
                      <div>
                        <div className="text-zinc-200">{user.spotifyArtistName}</div>
                        {user.spotifyArtistUrl && (
                          <a
                            href={user.spotifyArtistUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-violet-300 hover:text-violet-200"
                          >
                            Open Spotify
                          </a>
                        )}
                      </div>
                    ) : (
                      <span className="text-zinc-500">—</span>
                    )}
                  </td>
                  <td className="px-4 py-4 text-zinc-300">
                    {user.spotifyMonthlyListeners != null
                      ? formatCompactNumber(user.spotifyMonthlyListeners)
                      : "—"}
                  </td>
                  <td className="px-4 py-4 capitalize text-zinc-300">{user.rapDevStatus}</td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId === user.id}
                        onClick={() => updateStatus(user.id, "approved", true)}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-200 transition hover:bg-emerald-500/20 disabled:opacity-60"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === user.id}
                        onClick={() => updateStatus(user.id, "rejected")}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-60"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

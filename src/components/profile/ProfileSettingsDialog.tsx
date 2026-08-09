"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { Loader2 } from "lucide-react";

interface ProfileSettingsDialogProps {
  open: boolean;
  onClose: () => void;
}

export function ProfileSettingsDialog({ open, onClose }: ProfileSettingsDialogProps) {
  const { data: session, update } = useSession();
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [image, setImage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!open) return;
    setUsername(session?.user?.username ?? "");
    setDisplayName(session?.user?.name ?? "");
    setImage(session?.user?.image ?? "");
    setError(null);
    setSaved(false);
  }, [open, session?.user?.image, session?.user?.name, session?.user?.username]);

  if (!open) return null;

  const save = async () => {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const response = await fetch("/api/users/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim() || undefined,
          name: displayName.trim() || null,
          image: image.trim() || null,
        }),
      });
      const json = (await response.json()) as { error?: string; user?: { username?: string | null; name?: string | null; image?: string | null } };
      if (!response.ok) throw new Error(json.error ?? "Could not save profile.");

      await update({
        profile: {
          username: json.user?.username ?? username.trim(),
          name: json.user?.name ?? displayName.trim(),
          image: json.user?.image ?? image.trim(),
        },
      });
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-5 shadow-2xl">
        <h2 className="text-lg font-semibold text-zinc-100">Profile settings</h2>
        <p className="mt-1 text-sm text-zinc-500">Change your username and profile picture.</p>

        <div className="mt-4 space-y-3">
          <label className="block text-xs uppercase tracking-wide text-zinc-500">
            Username
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="your_handle"
              className="mt-1 w-full rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-violet-500/50"
            />
          </label>
          <label className="block text-xs uppercase tracking-wide text-zinc-500">
            Display name
            <input
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              className="mt-1 w-full rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-violet-500/50"
            />
          </label>
          <label className="block text-xs uppercase tracking-wide text-zinc-500">
            Profile picture URL
            <input
              value={image}
              onChange={(event) => setImage(event.target.value)}
              placeholder="https://..."
              className="mt-1 w-full rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-violet-500/50"
            />
          </label>
        </div>

        {error && <p className="mt-3 text-sm text-rose-300">{error}</p>}
        {saved && <p className="mt-3 text-sm text-emerald-300">Profile saved.</p>}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-purple-900/30 px-4 py-2 text-sm text-zinc-400 hover:text-zinc-200"
          >
            Close
          </button>
          <button
            type="button"
            onClick={save}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-500 px-4 py-2 text-sm font-semibold text-black hover:bg-violet-400 disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { Loader2, Radio, Trash2, Video } from "lucide-react";
import { resolveMediaEmbed } from "@/lib/announcements/embed";
import type { Announcement, AnnouncementKind } from "@/lib/announcements/types";
import { cn } from "@/lib/utils";

interface Props {
  onPosted: () => void;
}

export function RapDevAnnouncementComposer({ onPosted }: Props) {
  const [kind, setKind] = useState<AnnouncementKind>("video");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [isLive, setIsLive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          title,
          body: body || undefined,
          mediaUrl,
          isLive: kind === "live" ? true : isLive,
        }),
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(json.error ?? "Could not post announcement.");

      setTitle("");
      setBody("");
      setMediaUrl("");
      setIsLive(false);
      onPosted();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not post announcement.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      className="space-y-4 rounded-xl border border-violet-500/20 bg-violet-500/5 p-4"
    >
      <div>
        <h2 className="text-sm font-semibold text-violet-200">Post announcement</h2>
        <p className="text-xs text-zinc-500">
          Share a video update or go live — paste a YouTube or Twitch link.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["video", "live"] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setKind(value)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs capitalize transition",
              kind === value
                ? "border-violet-500/40 bg-violet-500/15 text-violet-200"
                : "border-purple-900/30 text-zinc-400 hover:text-zinc-200",
            )}
          >
            {value === "live" ? <Radio className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
            {value === "live" ? "Live stream" : "Video"}
          </button>
        ))}
      </div>

      <input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="Title"
        maxLength={120}
        required
        className="w-full rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-violet-500/50"
      />

      <textarea
        value={body}
        onChange={(event) => setBody(event.target.value)}
        placeholder="Optional caption"
        maxLength={500}
        rows={2}
        className="w-full rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-violet-500/50"
      />

      <input
        value={mediaUrl}
        onChange={(event) => setMediaUrl(event.target.value)}
        placeholder="YouTube or Twitch URL"
        type="url"
        required
        className="w-full rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-violet-500/50"
      />

      {kind === "video" && (
        <label className="flex items-center gap-2 text-xs text-zinc-400">
          <input
            type="checkbox"
            checked={isLive}
            onChange={(event) => setIsLive(event.target.checked)}
            className="rounded border-purple-900/40"
          />
          Mark as live stream
        </label>
      )}

      {error && (
        <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={busy}
        className="inline-flex items-center gap-2 rounded-lg bg-violet-500 px-4 py-2 text-sm font-medium text-black transition hover:bg-violet-400 disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        Publish
      </button>
    </form>
  );
}

export function AnnouncementCard({
  announcement,
  canDelete,
  onDelete,
}: {
  announcement: Announcement;
  canDelete?: boolean;
  onDelete?: (id: string) => void;
}) {
  const embed = resolveMediaEmbed(announcement.mediaUrl, announcement.isLive);

  return (
    <article className="overflow-hidden rounded-xl border border-purple-900/25 bg-[#0a0a0f]">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-purple-900/20 px-4 py-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-medium text-zinc-100">{announcement.title}</h3>
            {announcement.isLive && (
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400" />
                Live
              </span>
            )}
            <span className="rounded-full border border-purple-900/30 px-2 py-0.5 text-[10px] uppercase tracking-wide text-zinc-500">
              {announcement.kind}
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-500">
            {announcement.authorName} · {new Date(announcement.createdAt).toLocaleString()}
          </p>
        </div>

        {canDelete && onDelete && (
          <button
            type="button"
            onClick={() => onDelete(announcement.id)}
            className="rounded-lg border border-rose-500/20 p-2 text-rose-300 transition hover:bg-rose-500/10"
            aria-label="Delete announcement"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {announcement.body && (
        <p className="px-4 py-3 text-sm leading-relaxed text-zinc-400">{announcement.body}</p>
      )}

      {embed.embedUrl ? (
        <div className="aspect-video w-full bg-black">
          <iframe
            src={embed.embedUrl}
            title={announcement.title}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : (
        <div className="px-4 py-3">
          <a
            href={embed.watchUrl}
            target="_blank"
            rel="noreferrer"
            className="text-sm text-violet-300 hover:text-violet-200"
          >
            Open media link
          </a>
        </div>
      )}
    </article>
  );
}

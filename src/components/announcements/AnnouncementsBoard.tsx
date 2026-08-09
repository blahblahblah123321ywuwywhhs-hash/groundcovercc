"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { Loader2, Megaphone, RefreshCw } from "lucide-react";
import {
  AnnouncementCard,
  RapDevAnnouncementComposer,
} from "@/components/announcements/AnnouncementParts";
import type { Announcement } from "@/lib/announcements/types";

export function AnnouncementsBoard() {
  const { data: session } = useSession();
  const isDev = session?.user?.mode === "dev";
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnnouncements = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/announcements");
      const json = (await response.json()) as {
        announcements?: Announcement[];
        error?: string;
      };
      if (!response.ok) throw new Error(json.error ?? "Could not load announcements.");
      setAnnouncements(json.announcements ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load announcements.");
      setAnnouncements([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const deleteAnnouncement = async (id: string) => {
    try {
      const response = await fetch(`/api/announcements?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(json.error ?? "Could not delete announcement.");
      await loadAnnouncements();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete announcement.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold text-zinc-100">
            <Megaphone className="h-5 w-5 text-violet-400" />
            Announcements
          </h1>
          <p className="text-sm text-zinc-500">
            Video updates and live streams from Rap Devs — separate from the Big Moves feed.
          </p>
        </div>
        <button
          type="button"
          onClick={loadAnnouncements}
          className="inline-flex items-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2 text-sm text-zinc-300 transition hover:border-violet-500/40"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {isDev && <RapDevAnnouncementComposer onPosted={loadAnnouncements} />}

      {error && (
        <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {loading && announcements.length === 0 ? (
        <div className="flex justify-center py-16 text-zinc-500">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : announcements.length === 0 ? (
        <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] px-4 py-10 text-center text-sm text-zinc-500">
          No announcements yet.
          {isDev ? " Post a video or live stream above." : " Check back for Rap Dev updates."}
        </div>
      ) : (
        <div className="grid gap-4">
          {announcements.map((announcement) => (
            <AnnouncementCard
              key={announcement.id}
              announcement={announcement}
              canDelete={isDev && announcement.authorUserId === session?.user?.id}
              onDelete={deleteAnnouncement}
            />
          ))}
        </div>
      )}
    </div>
  );
}

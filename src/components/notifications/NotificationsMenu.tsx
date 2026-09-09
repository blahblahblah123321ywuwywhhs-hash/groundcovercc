"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import Link from "next/link";
import { Bell, BellOff, Megaphone, Rocket, UserPlus } from "lucide-react";
import type { Announcement } from "@/lib/announcements/types";
import type { PremiereLaunch } from "@/lib/demo/types";
import type { FollowerNotification } from "@/lib/follows/types";
import {
  ARTIST_FOLLOW_EVENT,
  fetchFollowerNotifications,
  fetchFollowingArtistIds,
  migrateLegacyFollows,
} from "@/lib/follows/client";
import {
  countUnreadAnnouncements,
  countUnreadFollowers,
  countUnreadPremieres,
  getNotificationsLastSeenAt,
  getSeenFollowerIds,
  getSeenPremiereIds,
  markAllNotificationsRead,
} from "@/lib/notifications/read-state";
import { useSettings } from "@/lib/settings/context";
import { cn } from "@/lib/utils";

function formatWhen(timestamp: number): string {
  return new Date(timestamp).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function NotificationsMenu() {
  const { settings, updateSettings } = useSettings();
  const panelRef = useRef<HTMLDivElement>(null);
  const clickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [open, setOpen] = useState(false);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [premieres, setPremieres] = useState<PremiereLaunch[]>([]);
  const [following, setFollowing] = useState<string[]>([]);
  const [followerNotifications, setFollowerNotifications] = useState<FollowerNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastSeenAt, setLastSeenAt] = useState(0);
  const [seenPremiereIds, setSeenPremiereIds] = useState<Set<string>>(new Set());
  const [seenFollowerIds, setSeenFollowerIds] = useState<Set<string>>(new Set());

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      await migrateLegacyFollows();
      const [announcementsRes, premiereRes, followingIds, followerAlerts] = await Promise.all([
        fetch("/api/announcements"),
        fetch("/api/premiere"),
        fetchFollowingArtistIds(),
        fetchFollowerNotifications(),
      ]);

      if (announcementsRes.ok) {
        const json = (await announcementsRes.json()) as { announcements?: Announcement[] };
        setAnnouncements(json.announcements ?? []);
      }

      if (premiereRes.ok) {
        const json = (await premiereRes.json()) as { premieres?: PremiereLaunch[] };
        const upcoming = (json.premieres ?? [])
          .filter((item) => item.premiereAt > Date.now())
          .sort((a, b) => a.premiereAt - b.premiereAt);
        setPremieres(upcoming);
      }

      setFollowing(followingIds);
      setFollowerNotifications(followerAlerts);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLastSeenAt(getNotificationsLastSeenAt());
    setSeenPremiereIds(getSeenPremiereIds());
    setSeenFollowerIds(getSeenFollowerIds());
    loadFeed();
    const interval = setInterval(loadFeed, 60_000);
    return () => clearInterval(interval);
  }, [loadFeed]);

  useEffect(() => {
    const onFollowChange = () => {
      void loadFeed();
    };
    window.addEventListener(ARTIST_FOLLOW_EVENT, onFollowChange);
    return () => window.removeEventListener(ARTIST_FOLLOW_EVENT, onFollowChange);
  }, [loadFeed]);

  useEffect(() => {
    function onClickOutside(event: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  const followingSet = useMemo(() => new Set(following), [following]);

  const filteredPremieres = useMemo(() => {
    if (!settings.notificationsEnabled || !settings.premiereAlerts) return [];
    return premieres.filter((item) => followingSet.has(item.artistUserId));
  }, [followingSet, premieres, settings.notificationsEnabled, settings.premiereAlerts]);

  const filteredAnnouncements = useMemo(() => {
    if (!settings.notificationsEnabled || !settings.announcementAlerts) return [];
    return announcements.filter((item) => followingSet.has(item.authorUserId));
  }, [announcements, followingSet, settings.announcementAlerts, settings.notificationsEnabled]);

  const filteredFollowerNotifications = useMemo(() => {
    if (!settings.notificationsEnabled || !settings.followerAlerts) return [];
    return followerNotifications;
  }, [followerNotifications, settings.followerAlerts, settings.notificationsEnabled]);

  const unreadCount = useMemo(() => {
    const announcementUnread = countUnreadAnnouncements(
      filteredAnnouncements,
      lastSeenAt,
    );
    const premiereUnread = countUnreadPremieres(
      filteredPremieres.map((item) => item.id),
      seenPremiereIds,
    );
    const followerUnread = countUnreadFollowers(
      filteredFollowerNotifications.map((item) => item.id),
      seenFollowerIds,
    );
    return announcementUnread + premiereUnread + followerUnread;
  }, [
    filteredAnnouncements,
    filteredFollowerNotifications,
    filteredPremieres,
    lastSeenAt,
    seenFollowerIds,
    seenPremiereIds,
  ]);

  const openPanel = () => {
    const seenAt = markAllNotificationsRead({
      announcementTimestamps: filteredAnnouncements.map((item) => item.createdAt),
      premiereIds: filteredPremieres.map((item) => item.id),
      followerIds: filteredFollowerNotifications.map((item) => item.id),
    });
    setLastSeenAt(seenAt);
    setSeenPremiereIds(getSeenPremiereIds());
    setSeenFollowerIds(getSeenFollowerIds());
    setOpen(true);
  };

  const closePanel = () => setOpen(false);

  const toggleOpen = () => {
    if (open) closePanel();
    else openPanel();
  };

  const handleBellClick = () => {
    if (clickTimerRef.current) clearTimeout(clickTimerRef.current);
    clickTimerRef.current = setTimeout(() => {
      toggleOpen();
      clickTimerRef.current = null;
    }, 220);
  };

  const handleBellDoubleClick = (event: ReactMouseEvent) => {
    event.preventDefault();
    if (clickTimerRef.current) {
      clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
    }
    updateSettings({ notificationsEnabled: !settings.notificationsEnabled });
    setOpen(false);
  };

  useEffect(() => {
    return () => {
      if (clickTimerRef.current) clearTimeout(clickTimerRef.current);
    };
  }, []);

  const notificationsPaused = !settings.notificationsEnabled;
  const displayCount = open || notificationsPaused ? 0 : unreadCount;
  const hasFollows = following.length > 0;
  const hasFollowerAlerts = filteredFollowerNotifications.length > 0;

  function followerProfileHref(item: FollowerNotification): string {
    if (item.followerUsername) return `/profile/${item.followerUsername}`;
    return "/following";
  }

  function followerDisplayName(item: FollowerNotification): string {
    return item.followerName ?? item.followerUsername ?? "Someone";
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={handleBellClick}
        onDoubleClick={handleBellDoubleClick}
        title={
          notificationsPaused
            ? "Notifications paused — double-click to turn on"
            : "Notifications — double-click to pause"
        }
        className={cn(
          "relative rounded-lg border border-zinc-800/50 bg-zinc-900/50 p-2 text-zinc-400 transition hover:border-zinc-700/50 hover:text-zinc-200",
          open && "border-zinc-600/50 text-zinc-300",
          notificationsPaused && "border-zinc-700/30 text-zinc-600",
          !notificationsPaused && displayCount > 0 && "text-amber-400/90",
        )}
        aria-label={notificationsPaused ? "Notifications paused" : "Notifications"}
        aria-pressed={!notificationsPaused}
      >
        {notificationsPaused ? (
          <BellOff className="h-4 w-4" />
        ) : (
          <Bell className="h-4 w-4" />
        )}
        {displayCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
            {displayCount > 9 ? "9+" : displayCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 flex max-h-[min(28rem,calc(100dvh-6rem))] w-96 flex-col overflow-hidden rounded-xl border border-zinc-800/40 bg-[#181818] shadow-2xl shadow-black/50">
          <div className="shrink-0 border-b border-zinc-800/40 px-4 py-3">
            <h3 className="text-sm font-semibold text-zinc-100">Notifications</h3>
            <p className="text-xs text-zinc-500">
              {notificationsPaused
                ? "Paused — double-click the bell to turn alerts back on"
                : `Drops, announcements, and new followers${hasFollows ? ` · ${following.length} followed` : ""}`}
            </p>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {!hasFollows && !hasFollowerAlerts && (
              <div className="mb-4 rounded-lg border border-zinc-700/40 bg-zinc-800/40 px-3 py-3 text-xs text-zinc-400">
                Follow Rap Dev artists on{" "}
                <Link href="/premiere" onClick={closePanel} className="text-zinc-300 hover:underline">
                  Premiere
                </Link>{" "}
                to get drop and announcement alerts here.
              </div>
            )}

            {filteredFollowerNotifications.length > 0 && (
              <section className="mb-4">
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">
                    <UserPlus className="h-3.5 w-3.5 text-emerald-400" />
                    New followers
                  </div>
                  <Link
                    href="/profile/edit"
                    onClick={closePanel}
                    className="text-[11px] text-zinc-300 hover:underline"
                  >
                    Your profile
                  </Link>
                </div>
                {!settings.followerAlerts ? (
                  <p className="rounded-lg border border-zinc-800/40 px-3 py-4 text-xs text-zinc-500">
                    Follower alerts are off in Settings.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {filteredFollowerNotifications.slice(0, 5).map((item) => (
                      <Link
                        key={item.id}
                        href={followerProfileHref(item)}
                        onClick={closePanel}
                        className="block rounded-lg border border-zinc-800/40 bg-zinc-900/30 px-3 py-2.5 transition hover:border-zinc-600/50"
                      >
                        <p className="text-sm font-medium text-zinc-100">
                          {followerDisplayName(item)} started following you
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-500">{formatWhen(item.createdAt)}</p>
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            )}

            <section className="mb-4">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">
                  <Rocket className="h-3.5 w-3.5 text-zinc-400" />
                  Premiere drops
                </div>
                <Link
                  href="/premiere"
                  onClick={closePanel}
                  className="text-[11px] text-zinc-300 hover:underline"
                >
                  View all
                </Link>
              </div>
              {!settings.premiereAlerts ? (
                <p className="rounded-lg border border-zinc-800/40 px-3 py-4 text-xs text-zinc-500">
                  Premiere alerts are off in Settings.
                </p>
              ) : loading && filteredPremieres.length === 0 ? (
                <p className="rounded-lg border border-zinc-800/40 px-3 py-4 text-xs text-zinc-500">
                  Loading premieres…
                </p>
              ) : filteredPremieres.length === 0 ? (
                <p className="rounded-lg border border-zinc-800/40 px-3 py-4 text-xs text-zinc-500">
                  No premiere alerts from followed artists.
                </p>
              ) : (
                <div className="space-y-2">
                  {filteredPremieres.slice(0, 4).map((item) => (
                    <Link
                      key={item.id}
                      href="/premiere"
                      onClick={closePanel}
                      className="block rounded-lg border border-zinc-800/40 bg-zinc-900/30 px-3 py-2.5 transition hover:border-zinc-600/50"
                    >
                      <p className="text-sm font-medium text-zinc-100">
                        {item.symbol} · {item.name}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {item.artistName} · {formatWhen(item.premiereAt)}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section>
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">
                  <Megaphone className="h-3.5 w-3.5 text-sky-400" />
                  Announcements
                </div>
                <Link
                  href="/announcements"
                  onClick={closePanel}
                  className="text-[11px] text-zinc-300 hover:underline"
                >
                  View all
                </Link>
              </div>
              {!settings.announcementAlerts ? (
                <p className="rounded-lg border border-zinc-800/40 px-3 py-4 text-xs text-zinc-500">
                  Announcement alerts are off in Settings.
                </p>
              ) : loading && filteredAnnouncements.length === 0 ? (
                <p className="rounded-lg border border-zinc-800/40 px-3 py-4 text-xs text-zinc-500">
                  Loading announcements…
                </p>
              ) : filteredAnnouncements.length === 0 ? (
                <p className="rounded-lg border border-zinc-800/40 px-3 py-4 text-xs text-zinc-500">
                  No announcement alerts from followed artists.
                </p>
              ) : (
                <div className="space-y-2">
                  {filteredAnnouncements.slice(0, 5).map((item) => (
                    <Link
                      key={item.id}
                      href="/announcements"
                      onClick={closePanel}
                      className="block rounded-lg border border-zinc-800/40 bg-zinc-900/30 px-3 py-2.5 transition hover:border-zinc-600/50"
                    >
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-zinc-100">{item.title}</p>
                        {item.isLive && (
                          <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] text-rose-300">
                            LIVE
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {item.authorName} · {formatWhen(item.createdAt)}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}

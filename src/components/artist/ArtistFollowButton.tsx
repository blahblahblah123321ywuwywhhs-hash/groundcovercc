"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, BellOff, Loader2, Users } from "lucide-react";
import {
  ARTIST_FOLLOW_EVENT,
  fetchArtistFollowStats,
  migrateLegacyFollows,
  toggleArtistFollow,
} from "@/lib/follows/client";
import { cn } from "@/lib/utils";

interface ArtistFollowButtonProps {
  artistUserId: string;
  artistUsername?: string | null;
  compact?: boolean;
  showFollowerCount?: boolean;
  className?: string;
}

export function ArtistFollowButton({
  artistUserId,
  artistUsername,
  compact = false,
  showFollowerCount = false,
  className,
}: ArtistFollowButtonProps) {
  const [following, setFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    const stats = await fetchArtistFollowStats(artistUserId);
    setFollowing(stats.following);
    setFollowerCount(stats.followerCount);
    setLoaded(true);
  }, [artistUserId]);

  useEffect(() => {
    void migrateLegacyFollows().then(refresh);
    const onChange = () => {
      void refresh();
    };
    window.addEventListener(ARTIST_FOLLOW_EVENT, onChange);
    return () => window.removeEventListener(ARTIST_FOLLOW_EVENT, onChange);
  }, [refresh]);

  const handleToggle = async () => {
    setBusy(true);
    try {
      const result = await toggleArtistFollow(artistUserId);
      setFollowing(result.following);
      setFollowerCount(result.followerCount);
    } catch {
      // Keep current state on failure.
    } finally {
      setBusy(false);
    }
  };

  if (artistUserId.startsWith("demo-")) {
    return null;
  }

  if (!loaded) {
    return (
      <span className={cn("inline-flex items-center gap-2 text-xs text-zinc-500", className)}>
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        {!compact && "Loading…"}
      </span>
    );
  }

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {showFollowerCount && (
        <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500">
          <Users className="h-3.5 w-3.5" />
          {followerCount.toLocaleString()} follower{followerCount === 1 ? "" : "s"}
        </span>
      )}
      <button
        type="button"
        onClick={handleToggle}
        disabled={busy}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs transition disabled:opacity-60",
          following
            ? "border-violet-500/30 bg-violet-500/10 text-violet-200"
            : "border-purple-900/30 text-zinc-400 hover:text-zinc-200",
          compact && "px-2 py-1.5",
        )}
      >
        {busy ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : following ? (
          <Bell className="h-3.5 w-3.5" />
        ) : (
          <BellOff className="h-3.5 w-3.5" />
        )}
        {compact
          ? following
            ? "Following"
            : "Follow"
          : following
            ? "Notifications On"
            : "Follow Artist"}
      </button>
      {artistUsername && (
        <Link
          href={`/profile/${artistUsername}`}
          className="text-xs text-violet-300 hover:underline"
        >
          View profile
        </Link>
      )}
    </div>
  );
}

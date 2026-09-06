"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, UserMinus, Users } from "lucide-react";
import type { FollowAccountSummary } from "@/lib/follows/types";
import {
  ARTIST_FOLLOW_EVENT,
  fetchFollowingAccounts,
  migrateLegacyFollows,
  toggleArtistFollow,
} from "@/lib/follows/client";

function profileHref(account: FollowAccountSummary): string {
  if (account.username) return `/profile/${account.username}`;
  return "/premiere";
}

function displayName(account: FollowAccountSummary): string {
  return account.name ?? account.username ?? "Artist";
}

export function FollowingView() {
  const [following, setFollowing] = useState<FollowAccountSummary[]>([]);
  const [followingCount, setFollowingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      await migrateLegacyFollows();
      const data = await fetchFollowingAccounts();
      setFollowing(data.following);
      setFollowingCount(data.followingCount);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const onChange = () => {
      void refresh();
    };
    window.addEventListener(ARTIST_FOLLOW_EVENT, onChange);
    return () => window.removeEventListener(ARTIST_FOLLOW_EVENT, onChange);
  }, [refresh]);

  const handleUnfollow = async (artistUserId: string) => {
    setBusyId(artistUserId);
    try {
      await toggleArtistFollow(artistUserId);
      await refresh();
    } catch {
      // Keep list on failure.
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-zinc-100">Following</h1>
        <p className="text-sm text-zinc-500">
          Rap Dev artists you follow for premiere drops and announcements.
        </p>
      </div>

      <div className="flex flex-wrap gap-4 text-sm">
        <Metric label="Following" value={followingCount.toLocaleString()} />
      </div>

      {loading ? (
        <div className="flex items-center gap-2 rounded-xl border border-zinc-800/40 bg-[#181818] px-4 py-10 text-sm text-zinc-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading followed artists…
        </div>
      ) : following.length === 0 ? (
        <div className="rounded-xl border border-zinc-800/40 bg-[#181818] px-4 py-10 text-center text-sm text-zinc-500">
          You are not following anyone yet. Browse{" "}
          <Link href="/premiere" className="text-zinc-300 hover:underline">
            Premiere
          </Link>{" "}
          or artist profiles and tap Follow.
        </div>
      ) : (
        <div className="space-y-2">
          {following.map((account) => (
            <div
              key={account.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800/40 bg-[#181818] px-4 py-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Avatar account={account} />
                <div className="min-w-0">
                  <Link
                    href={profileHref(account)}
                    className="block truncate font-semibold text-zinc-200 hover:underline"
                  >
                    {displayName(account)}
                  </Link>
                  {account.username && (
                    <p className="truncate text-sm text-zinc-500">@{account.username}</p>
                  )}
                  <p className="text-xs text-zinc-600">
                    Followed {new Date(account.followedAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleUnfollow(account.id)}
                disabled={busyId === account.id}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-800/50 px-3 py-1.5 text-xs text-zinc-400 transition hover:border-zinc-600/50 hover:text-zinc-200 disabled:opacity-60"
              >
                {busyId === account.id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <UserMinus className="h-3.5 w-3.5" />
                )}
                Unfollow
              </button>
            </div>
          ))}
        </div>
      )}

      <Link
        href="/premiere"
        className="inline-flex items-center gap-2 text-sm text-zinc-300 hover:underline"
      >
        <Users className="h-4 w-4" />
        Discover more artists
      </Link>
    </div>
  );
}

function Avatar({ account }: { account: FollowAccountSummary }) {
  if (account.image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={account.image}
        alt=""
        className="h-11 w-11 shrink-0 rounded-full object-cover"
        referrerPolicy="no-referrer"
      />
    );
  }
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-sm font-semibold text-zinc-500">
      {displayName(account).slice(0, 1).toUpperCase()}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="font-semibold text-zinc-100">{value}</p>
    </div>
  );
}

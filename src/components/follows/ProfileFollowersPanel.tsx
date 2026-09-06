"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import type { FollowAccountSummary } from "@/lib/follows/types";
import { fetchFollowerAccounts } from "@/lib/follows/client";

interface ProfileFollowersPanelProps {
  artistUserId: string;
  isSelf: boolean;
}

function profileHref(account: FollowAccountSummary): string | null {
  if (account.username) return `/profile/${account.username}`;
  return null;
}

function displayName(account: FollowAccountSummary): string {
  return account.name ?? account.username ?? "Fan";
}

export function ProfileFollowersPanel({ artistUserId, isSelf }: ProfileFollowersPanelProps) {
  const [followers, setFollowers] = useState<FollowAccountSummary[]>([]);
  const [followerCount, setFollowerCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const data = await fetchFollowerAccounts(artistUserId);
      if (cancelled) return;
      setFollowers(data.followers);
      setFollowerCount(data.followerCount);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [artistUserId]);

  if (loading) {
    return (
      <section className="mt-6">
        <h2 className="mb-3 text-sm font-semibold text-zinc-200">Followers</h2>
        <p className="flex items-center gap-2 rounded-lg border border-zinc-800/40 px-4 py-6 text-sm text-zinc-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading followers…
        </p>
      </section>
    );
  }

  if (followerCount === 0) {
    return (
      <section className="mt-6">
        <h2 className="mb-3 text-sm font-semibold text-zinc-200">Followers</h2>
        <p className="rounded-lg border border-zinc-800/40 px-4 py-6 text-sm text-zinc-500">
          {isSelf ? "No followers yet. Share your profile to grow your audience." : "No followers yet."}
        </p>
      </section>
    );
  }

  return (
    <section className="mt-6">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-200">
          Followers · {followerCount.toLocaleString()}
        </h2>
      </div>
      <div className="space-y-2">
        {followers.map((account) => {
          const href = profileHref(account);
          const inner = (
            <>
              <Avatar account={account} />
              <div className="min-w-0">
                <p className="truncate font-medium text-zinc-100">{displayName(account)}</p>
                {account.username && (
                  <p className="truncate text-xs text-zinc-500">@{account.username}</p>
                )}
                <p className="text-xs text-zinc-600">
                  Followed {new Date(account.followedAt).toLocaleDateString()}
                </p>
              </div>
            </>
          );

          if (href) {
            return (
              <Link
                key={`${account.id}-${account.followedAt}`}
                href={href}
                className="flex items-center gap-3 rounded-lg border border-zinc-800/40 bg-zinc-900/30 px-4 py-3 transition hover:border-zinc-600/50"
              >
                {inner}
              </Link>
            );
          }

          return (
            <div
              key={`${account.id}-${account.followedAt}`}
              className="flex items-center gap-3 rounded-lg border border-zinc-800/40 bg-zinc-900/30 px-4 py-3"
            >
              {inner}
            </div>
          );
        })}
      </div>
      {!isSelf && followerCount > followers.length && (
        <p className="mt-2 text-xs text-zinc-500">
          Showing recent {followers.length} of {followerCount.toLocaleString()} followers.
        </p>
      )}
    </section>
  );
}

function Avatar({ account }: { account: FollowAccountSummary }) {
  if (account.image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={account.image}
        alt=""
        className="h-10 w-10 shrink-0 rounded-full object-cover"
        referrerPolicy="no-referrer"
      />
    );
  }
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-sm font-semibold text-zinc-500">
      {displayName(account).slice(0, 1).toUpperCase()}
    </div>
  );
}

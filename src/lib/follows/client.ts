"use client";

import type { FollowAccountSummary, FollowerNotification } from "@/lib/follows/types";

const LEGACY_STORAGE_KEY = "groundcover-premiere-follows";
export const ARTIST_FOLLOW_EVENT = "groundcover:artist-follows";

let migrationDone = false;

function dispatchFollowChange() {
  window.dispatchEvent(new CustomEvent(ARTIST_FOLLOW_EVENT));
}

export async function fetchFollowingArtistIds(): Promise<string[]> {
  const response = await fetch("/api/users/follows");
  if (!response.ok) return [];
  const json = (await response.json()) as { following?: string[] };
  return json.following ?? [];
}

export async function fetchFollowingAccounts(): Promise<{
  following: FollowAccountSummary[];
  followingCount: number;
}> {
  const response = await fetch("/api/users/follows/following");
  if (!response.ok) {
    return { following: [], followingCount: 0 };
  }
  return (await response.json()) as {
    following: FollowAccountSummary[];
    followingCount: number;
  };
}

export async function fetchFollowerAccounts(artistUserId: string): Promise<{
  followerCount: number;
  followers: FollowAccountSummary[];
  isSelf: boolean;
}> {
  const response = await fetch(
    `/api/users/follows/followers?artistUserId=${encodeURIComponent(artistUserId)}`,
  );
  if (!response.ok) {
    return { followerCount: 0, followers: [], isSelf: false };
  }
  return (await response.json()) as {
    followerCount: number;
    followers: FollowAccountSummary[];
    isSelf: boolean;
  };
}

export async function fetchFollowerNotifications(): Promise<FollowerNotification[]> {
  const response = await fetch("/api/users/follows/notifications");
  if (!response.ok) return [];
  const json = (await response.json()) as { notifications?: FollowerNotification[] };
  return json.notifications ?? [];
}

export async function migrateLegacyFollows(): Promise<void> {
  if (migrationDone || typeof window === "undefined") return;
  migrationDone = true;

  try {
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as string[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      return;
    }

    await fetch("/api/users/follows", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ artistUserIds: parsed }),
    });
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    dispatchFollowChange();
  } catch {
    // Ignore migration failures — user can follow again manually.
  }
}

export async function fetchArtistFollowStats(artistUserId: string): Promise<{
  followerCount: number;
  following: boolean;
}> {
  const response = await fetch(
    `/api/users/follows/stats?artistUserId=${encodeURIComponent(artistUserId)}`,
  );
  if (!response.ok) {
    return { followerCount: 0, following: false };
  }
  return (await response.json()) as { followerCount: number; following: boolean };
}

export async function toggleArtistFollow(artistUserId: string): Promise<{
  following: boolean;
  followerCount: number;
}> {
  const stats = await fetchArtistFollowStats(artistUserId);
  const response = await fetch(
    stats.following
      ? `/api/users/follows?artistUserId=${encodeURIComponent(artistUserId)}`
      : "/api/users/follows",
    stats.following
      ? { method: "DELETE" }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ artistUserId }),
        },
  );

  const json = (await response.json()) as {
    following?: boolean;
    followerCount?: number;
    error?: string;
  };

  if (!response.ok) {
    if (response.status === 401) {
      window.location.href = "/login?callbackUrl=" + encodeURIComponent(window.location.pathname);
      throw new Error("Sign in to follow artists.");
    }
    throw new Error(json.error ?? "Could not update follow.");
  }

  dispatchFollowChange();
  return {
    following: Boolean(json.following),
    followerCount: json.followerCount ?? stats.followerCount,
  };
}

export function isFollowingArtistLocal(
  artistUserId: string,
  followingIds: string[],
): boolean {
  return followingIds.includes(artistUserId);
}

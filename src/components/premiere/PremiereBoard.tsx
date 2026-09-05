"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, RefreshCw, Timer, Users } from "lucide-react";
import { ArtistFollowButton } from "@/components/artist/ArtistFollowButton";
import type { PremiereLaunch, RapDevProfile } from "@/lib/demo/types";
import { formatCountdown } from "@/lib/premiere/countdown";
import {
  ARTIST_FOLLOW_EVENT,
  fetchFollowingArtistIds,
  migrateLegacyFollows,
  isFollowingArtistLocal,
} from "@/lib/follows/client";
import { cn } from "@/lib/utils";

export function PremiereBoard() {
  const [premieres, setPremieres] = useState<PremiereLaunch[]>([]);
  const [rapDevs, setRapDevs] = useState<RapDevProfile[]>([]);
  const [following, setFollowing] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());

  const loadPremieres = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      await migrateLegacyFollows();
      const [response, followingIds] = await Promise.all([
        fetch("/api/premiere"),
        fetchFollowingArtistIds(),
      ]);
      const json = (await response.json()) as {
        premieres?: PremiereLaunch[];
        rapDevs?: RapDevProfile[];
        error?: string;
      };
      if (!response.ok) throw new Error(json.error ?? "Failed to load premieres");
      setPremieres(json.premieres ?? []);
      setRapDevs(json.rapDevs ?? []);
      setFollowing(followingIds);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load premieres");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPremieres();
  }, [loadPremieres]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const refreshFollowing = () => {
      void fetchFollowingArtistIds().then(setFollowing);
    };
    window.addEventListener(ARTIST_FOLLOW_EVENT, refreshFollowing);
    return () => window.removeEventListener(ARTIST_FOLLOW_EVENT, refreshFollowing);
  }, []);

  const followedPremieres = premieres.filter((premiere) =>
    isFollowingArtistLocal(premiere.artistUserId, following),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-zinc-100">Premiere Launches</h1>
          <p className="text-sm text-zinc-500">
            Follow Rap Dev artists to get premiere and announcement alerts in your bell.
          </p>
        </div>
        <button
          type="button"
          onClick={loadPremieres}
          className="inline-flex items-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/70 px-3 py-2 text-sm text-zinc-300 transition hover:border-violet-500/40"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {followedPremieres.length > 0 && (
        <section className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-4">
          <h2 className="mb-2 text-sm font-semibold text-violet-200">Artists You Follow</h2>
          <p className="text-xs text-zinc-400">
            {followedPremieres.length} upcoming drop
            {followedPremieres.length === 1 ? "" : "s"} in your notification feed.
          </p>
        </section>
      )}

      {loading ? (
        <div className="flex justify-center py-16 text-zinc-500">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-zinc-300">Upcoming Drops</h2>
            <div className="grid gap-3 lg:grid-cols-2">
              {premieres.map((premiere) => (
                <PremiereCard
                  key={premiere.id}
                  premiere={premiere}
                  now={now}
                  following={isFollowingArtistLocal(premiere.artistUserId, following)}
                />
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-zinc-300">Rap Dev Accounts</h2>
            <div className="grid gap-3 lg:grid-cols-2">
              {rapDevs.map((profile) => (
                <RapDevCard key={profile.userId} profile={profile} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function PremiereCard({
  premiere,
  now,
  following,
}: {
  premiere: PremiereLaunch;
  now: number;
  following: boolean;
}) {
  const live = premiere.premiereAt <= now;

  return (
    <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-zinc-500">{premiere.artistName}</p>
          <h3 className="text-lg font-semibold text-zinc-100">
            {premiere.name} <span className="text-zinc-500">(${premiere.symbol})</span>
          </h3>
          <p className="mt-1 text-sm text-zinc-400">{premiere.description}</p>
        </div>
        {following && (
          <span className="rounded-full bg-violet-500/15 px-2 py-1 text-xs text-violet-300">
            Following
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/50 px-3 py-2">
          <Timer className="h-4 w-4 text-violet-400" />
          <span className="font-mono text-sm text-zinc-100">
            {live ? "LIVE NOW" : formatCountdown(premiere.premiereAt, now)}
          </span>
        </div>

        {premiere.poolAddress ? (
          <Link
            href={`/token/${premiere.poolAddress}?lane=stack`}
            className="rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-2 text-sm text-violet-200 transition hover:bg-violet-500/20"
          >
            Stack this coin
          </Link>
        ) : (
          <Link
            href="/demo"
            className="rounded-lg border border-purple-900/30 px-3 py-2 text-sm text-zinc-400 transition hover:text-zinc-200"
          >
            Preview Demo
          </Link>
        )}
      </div>
    </div>
  );
}

function RapDevCard({ profile }: { profile: RapDevProfile }) {
  return (
    <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          {profile.username ? (
            <Link
              href={`/profile/${profile.username}`}
              className="font-semibold text-zinc-100 hover:text-violet-300"
            >
              {profile.name}
            </Link>
          ) : (
            <h3 className="font-semibold text-zinc-100">{profile.name}</h3>
          )}
          {profile.spotifyArtistName && (
            <p className="text-sm text-violet-300">{profile.spotifyArtistName}</p>
          )}
          <div className="mt-2 flex flex-wrap gap-3 text-xs text-zinc-500">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {profile.followerCount.toLocaleString()} followers
            </span>
            <span>
              {profile.upcomingPremieres} upcoming premiere
              {profile.upcomingPremieres === 1 ? "" : "s"}
            </span>
          </div>
        </div>

        <ArtistFollowButton artistUserId={profile.userId} artistUsername={profile.username} compact />
      </div>
    </div>
  );
}

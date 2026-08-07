"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, BellOff, Loader2, RefreshCw, Timer } from "lucide-react";
import type { PremiereLaunch, RapDevProfile } from "@/lib/demo/types";
import { formatCountdown } from "@/lib/premiere/countdown";
import {
  getFollowedRapDevIds,
  isFollowingRapDev,
  toggleFollowRapDev,
} from "@/lib/premiere/follows";
import { cn } from "@/lib/utils";

export function PremiereBoard() {
  const [premieres, setPremieres] = useState<PremiereLaunch[]>([]);
  const [rapDevs, setRapDevs] = useState<RapDevProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const [follows, setFollows] = useState<string[]>([]);

  const loadPremieres = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/premiere");
      const json = (await response.json()) as {
        premieres?: PremiereLaunch[];
        rapDevs?: RapDevProfile[];
        error?: string;
      };
      if (!response.ok) throw new Error(json.error ?? "Failed to load premieres");
      setPremieres(json.premieres ?? []);
      setRapDevs(json.rapDevs ?? []);
      setFollows(getFollowedRapDevIds());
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
    const onFollowChange = () => setFollows(getFollowedRapDevIds());
    window.addEventListener("groundcover:premiere-follows", onFollowChange);
    return () => window.removeEventListener("groundcover:premiere-follows", onFollowChange);
  }, []);

  const handleToggleFollow = (userId: string) => {
    toggleFollowRapDev(userId);
    setFollows(getFollowedRapDevIds());
  };

  const followedPremieres = premieres.filter((premiere) =>
    follows.includes(premiere.artistUserId),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-zinc-100">Premiere Launches</h1>
          <p className="text-sm text-zinc-500">
            Countdown drops from Rap Dev accounts. Turn on notifications to track coin launches.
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
          <h2 className="mb-2 text-sm font-semibold text-violet-200">Your Notifications</h2>
          <p className="text-xs text-zinc-400">
            {followedPremieres.length} upcoming drop
            {followedPremieres.length === 1 ? "" : "s"} from artists you follow.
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
                  following={follows.includes(premiere.artistUserId)}
                />
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-zinc-300">Rap Dev Accounts</h2>
            <div className="grid gap-3 lg:grid-cols-2">
              {rapDevs.map((profile) => (
                <RapDevCard
                  key={profile.userId}
                  profile={profile}
                  following={isFollowingRapDev(profile.userId)}
                  onToggleFollow={() => handleToggleFollow(profile.userId)}
                />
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
            href={`/token/${premiere.poolAddress}`}
            className="rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-2 text-sm text-violet-200 transition hover:bg-violet-500/20"
          >
            View Token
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

function RapDevCard({
  profile,
  following,
  onToggleFollow,
}: {
  profile: RapDevProfile;
  following: boolean;
  onToggleFollow: () => void;
}) {
  return (
    <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-zinc-100">{profile.name}</h3>
          {profile.spotifyArtistName && (
            <p className="text-sm text-violet-300">{profile.spotifyArtistName}</p>
          )}
          <p className="mt-1 text-xs text-zinc-500">
            {profile.upcomingPremieres} upcoming premiere
            {profile.upcomingPremieres === 1 ? "" : "s"}
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleFollow}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs transition",
            following
              ? "border-violet-500/30 bg-violet-500/10 text-violet-200"
              : "border-purple-900/30 text-zinc-400 hover:text-zinc-200",
          )}
        >
          {following ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
          {following ? "Notifications On" : "Notify Me"}
        </button>
      </div>
    </div>
  );
}

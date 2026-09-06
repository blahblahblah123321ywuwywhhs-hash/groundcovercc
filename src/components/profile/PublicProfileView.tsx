"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Rocket } from "lucide-react";
import type { Announcement } from "@/lib/announcements/types";
import { ArtistFollowButton } from "@/components/artist/ArtistFollowButton";
import { ProfileFollowersPanel } from "@/components/follows/ProfileFollowersPanel";
import { UserBadgeList } from "@/components/badges/UserBadgeList";
import { ProfileSocialLinks } from "@/components/profile/ProfileSocialLinks";
import type { PublicArtistProfile } from "@/lib/follows/types";
import { formatCompactNumber } from "@/lib/format";

interface PublicProfileViewProps {
  username: string;
}

export function PublicProfileView({ username }: PublicProfileViewProps) {
  const [profile, setProfile] = useState<PublicArtistProfile | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isSelf, setIsSelf] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/users/profile/${encodeURIComponent(username)}`);
        const json = (await response.json()) as {
          profile?: PublicArtistProfile;
          announcements?: Announcement[];
          isSelf?: boolean;
          error?: string;
        };
        if (!response.ok) throw new Error(json.error ?? "Profile not found.");
        if (cancelled) return;
        setProfile(json.profile ?? null);
        setAnnouncements(json.announcements ?? []);
        setIsSelf(Boolean(json.isSelf));
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Profile not found.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [username]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-zinc-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading profile…
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-6 text-sm text-rose-300">
          {error ?? "Profile not found."}
        </div>
        <p className="text-sm text-zinc-500">
          If you just picked a username, open{" "}
          <Link href="/profile/edit" className="text-zinc-300 hover:underline">
            Edit profile
          </Link>{" "}
          and tap <strong className="font-medium text-zinc-300">Claim &amp; save</strong> first.
        </p>
      </div>
    );
  }

  const displayName = profile.name ?? profile.username ?? "Artist";

  return (
    <div className="mx-auto w-full max-w-2xl">
      <Link
        href="/market"
        className="mb-4 inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-zinc-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </Link>

      <div className="overflow-hidden rounded-2xl border border-zinc-800/40 bg-[#181818]">
        <div className="relative h-40 sm:h-48">
          {profile.banner ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.banner} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-zinc-900/40 via-[#141414] to-sky-900/20" />
          )}
        </div>

        <div className="px-5 pb-6 pt-0 sm:px-6">
          <div className="-mt-12 mb-5 flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              <div className="h-24 w-24 overflow-hidden rounded-full border-4 border-[#181818] bg-zinc-800 shadow-xl">
                {profile.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.image}
                    alt=""
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-zinc-500">
                    {displayName.slice(0, 1).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="min-w-0 pb-1">
                <h1 className="truncate text-xl font-semibold text-zinc-100">{displayName}</h1>
                {profile.username && (
                  <p className="text-sm text-zinc-500">@{profile.username}</p>
                )}
                {profile.spotifyArtistName && (
                  <p className="text-sm text-zinc-300">{profile.spotifyArtistName}</p>
                )}
              </div>
            </div>

            {!isSelf && profile.isRapDev && (
              <ArtistFollowButton
                artistUserId={profile.id}
                showFollowerCount
              />
            )}
          </div>

          <div className="mb-5 flex flex-wrap gap-4 text-sm">
            <Stat label="Followers" value={profile.followerCount.toLocaleString()} />
            {isSelf && profile.followingCount != null && (
              <Stat label="Following" value={profile.followingCount.toLocaleString()} />
            )}
            {profile.spotifyMonthlyListeners != null && (
              <Stat
                label="Spotify listeners"
                value={formatCompactNumber(profile.spotifyMonthlyListeners)}
              />
            )}
            <Stat
              label="Upcoming premieres"
              value={String(profile.upcomingPremieres)}
            />
          </div>

          {profile.bio && (
            <p className="mb-5 text-sm leading-relaxed text-zinc-400">{profile.bio}</p>
          )}

          <ProfileSocialLinks
            twitter={profile.twitter}
            instagram={profile.instagram}
            soundcloud={profile.soundcloud}
            spotify={profile.spotify}
          />

          {profile.badges.length > 0 && (
            <div className="mb-5">
              <UserBadgeList badges={profile.badges} compact />
            </div>
          )}

          {(isSelf || profile.isRapDev) && (
            <div className="mb-5 flex flex-wrap gap-2">
              {isSelf && (
                <>
                  <Link
                    href="/following"
                    className="inline-flex rounded-lg border border-zinc-800/50 px-3 py-2 text-sm text-zinc-300 transition hover:border-zinc-600/50 hover:text-zinc-200"
                  >
                    Manage following
                  </Link>
                  <Link
                    href="/profile/edit"
                    className="inline-flex rounded-lg border border-zinc-800/50 px-3 py-2 text-sm text-zinc-300 transition hover:border-zinc-600/50 hover:text-zinc-200"
                  >
                    Edit profile
                  </Link>
                </>
              )}
            </div>
          )}

          {profile.isRapDev && (
            <ProfileFollowersPanel artistUserId={profile.id} isSelf={isSelf} />
          )}

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-200">Recent announcements</h2>
              <Link href="/announcements" className="text-xs text-zinc-300 hover:underline">
                View all
              </Link>
            </div>
            {announcements.length === 0 ? (
              <p className="rounded-lg border border-zinc-800/40 px-4 py-6 text-sm text-zinc-500">
                No announcements yet.
              </p>
            ) : (
              <div className="space-y-2">
                {announcements.map((item) => (
                  <Link
                    key={item.id}
                    href="/announcements"
                    className="block rounded-lg border border-zinc-800/40 bg-zinc-900/30 px-4 py-3 transition hover:border-zinc-600/50"
                  >
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-zinc-100">{item.title}</p>
                      {item.isLive && (
                        <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] text-rose-300">
                          LIVE
                        </span>
                      )}
                    </div>
                    {item.body && (
                      <p className="mt-1 line-clamp-2 text-sm text-zinc-500">{item.body}</p>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </section>

          {profile.isRapDev && (
            <Link
              href="/premiere"
              className="mt-5 inline-flex items-center gap-2 text-sm text-zinc-300 hover:underline"
            >
              <Rocket className="h-4 w-4" />
              See premiere drops
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="font-semibold text-zinc-100">{value}</p>
    </div>
  );
}

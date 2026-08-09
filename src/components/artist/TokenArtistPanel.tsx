"use client";

import Link from "next/link";
import { ArtistFollowButton } from "@/components/artist/ArtistFollowButton";
import { ProfileSocialLinks } from "@/components/profile/ProfileSocialLinks";
import type { PublicArtistProfile } from "@/lib/follows/types";
import { formatCompactNumber } from "@/lib/format";

interface TokenArtistPanelProps {
  artist: PublicArtistProfile;
}

export function TokenArtistPanel({ artist }: TokenArtistPanelProps) {
  const displayName = artist.name ?? artist.username ?? "Artist";

  return (
    <div className="mt-4 rounded-xl border border-purple-900/25 bg-zinc-900/30 p-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 overflow-hidden rounded-full bg-zinc-800">
            {artist.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={artist.image}
                alt=""
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm font-semibold text-zinc-500">
                {displayName.slice(0, 1).toUpperCase()}
              </div>
            )}
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-zinc-500">Launched by</p>
            {artist.username ? (
              <Link
                href={`/profile/${artist.username}`}
                className="font-semibold text-zinc-100 hover:text-violet-300"
              >
                {displayName}
              </Link>
            ) : (
              <p className="font-semibold text-zinc-100">{displayName}</p>
            )}
            <p className="text-xs text-zinc-500">
              {artist.followerCount.toLocaleString()} follower
              {artist.followerCount === 1 ? "" : "s"}
              {artist.spotifyMonthlyListeners != null &&
                ` · ${formatCompactNumber(artist.spotifyMonthlyListeners)} Spotify listeners`}
            </p>
          </div>
        </div>

        {artist.isRapDev && (
          <ArtistFollowButton
            artistUserId={artist.id}
            artistUsername={artist.username}
            compact
          />
        )}
      </div>

      <ProfileSocialLinks
        twitter={artist.twitter}
        instagram={artist.instagram}
        soundcloud={artist.soundcloud}
        spotify={artist.spotify}
      />
    </div>
  );
}

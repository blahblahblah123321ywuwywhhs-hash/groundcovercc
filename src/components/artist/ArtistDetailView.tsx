"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Map, Music2 } from "lucide-react";
import type { ArtistDetail } from "@/lib/spotify/artist-detail";
import { formatCompactNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

interface ArtistDetailViewProps {
  artist: ArtistDetail;
}

export function ArtistDetailView({ artist }: ArtistDetailViewProps) {
  return (
    <div className="mx-auto w-full max-w-3xl pb-10">
      <Link
        href="/market"
        className="mb-4 inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-zinc-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to market
      </Link>

      <div className="overflow-hidden rounded-2xl border border-purple-900/25 bg-[#0a0a0f]">
        <div className="relative h-44 bg-gradient-to-br from-violet-900/50 via-[#120818] to-fuchsia-900/20 sm:h-52">
          {artist.imageUrl && (
            <Image
              src={artist.imageUrl}
              alt=""
              fill
              className="object-cover opacity-35 blur-sm"
              unoptimized
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0f] via-[#0a0a0f]/40 to-transparent" />
        </div>

        <div className="px-5 pb-6 sm:px-6">
          <div className="-mt-14 mb-6 flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              <div
                className="relative h-28 w-28 overflow-hidden rounded-full border-4 border-[#0a0a0f] shadow-xl"
                style={{
                  boxShadow: "0 0 32px rgba(139,92,246,0.35)",
                }}
              >
                {artist.imageUrl ? (
                  <Image
                    src={artist.imageUrl}
                    alt={artist.name}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-violet-950 text-3xl font-bold text-violet-200">
                    {artist.name.slice(0, 1)}
                  </div>
                )}
              </div>
              <div className="pb-1">
                <p className="text-xs uppercase tracking-wide text-violet-300/80">
                  {artist.genreLabel}
                </p>
                <h1 className="text-2xl font-semibold text-zinc-50 sm:text-3xl">{artist.name}</h1>
                <p className="mt-1 text-sm text-zinc-500">{artist.synopsis.headline}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href={`/market?highlightArtist=${artist.spotifyId}`}
                className="inline-flex items-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/60 px-3 py-2 text-sm text-zinc-300 transition hover:border-violet-500/40 hover:text-zinc-100"
              >
                <Map className="h-4 w-4" />
                Find on map
              </Link>
              <a
                href={artist.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-[#1DB954] px-3 py-2 text-sm font-medium text-black transition hover:bg-[#1ed760]"
              >
                <ExternalLink className="h-4 w-4" />
                Open Spotify
              </a>
            </div>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="Monthly listeners" value={formatListeners(artist.monthlyListeners)} />
            <StatCard label="Followers" value={formatListeners(artist.followers)} />
            <StatCard label="Popularity" value={artist.popularity != null ? `${artist.popularity}/100` : "—"} />
            <StatCard label="Primary lane" value={artist.genreLabel} />
          </div>

          <section className="mb-6 rounded-xl border border-purple-900/20 bg-zinc-900/20 p-5">
            <div className="mb-3 flex items-center gap-2">
              <Music2 className="h-4 w-4 text-violet-400" />
              <h2 className="text-lg font-semibold text-zinc-100">About the music</h2>
            </div>
            <p className="text-sm leading-7 text-zinc-300">{artist.synopsis.summary}</p>
            <p className="mt-4 text-sm leading-6 text-zinc-500">
              <span className="font-medium text-zinc-400">Signature sound:</span>{" "}
              {artist.synopsis.signature}
            </p>
            <p className="mt-2 text-xs uppercase tracking-wide text-violet-300/70">
              {artist.synopsis.era}
            </p>
          </section>

          <section className="mb-6">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">
              Style & themes
            </h3>
            <div className="flex flex-wrap gap-2">
              {artist.synopsis.style.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-violet-500/25 bg-violet-500/10 px-3 py-1 text-xs text-violet-200"
                >
                  {tag}
                </span>
              ))}
              {artist.genres.slice(0, 4).map((genre) => (
                <span
                  key={genre}
                  className="rounded-full border border-purple-900/30 bg-zinc-900/50 px-3 py-1 text-xs text-zinc-400"
                >
                  {genre}
                </span>
              ))}
            </div>
          </section>

          <section>
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">
              Popular tracks
            </h3>
            <div className="space-y-2">
              {artist.topTracks.map((track, index) => (
                <a
                  key={track.id}
                  href={track.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 rounded-lg border border-purple-900/15 bg-zinc-900/30 px-3 py-2.5 transition hover:border-violet-500/30 hover:bg-violet-500/5"
                >
                  <span className="w-5 shrink-0 text-center font-mono text-xs text-zinc-600">
                    {index + 1}
                  </span>
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md bg-zinc-800">
                    {track.imageUrl ? (
                      <Image
                        src={track.imageUrl}
                        alt=""
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[10px] text-zinc-500">
                        ♪
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-zinc-100">{track.name}</p>
                    <p className="truncate text-xs text-zinc-500">{track.album}</p>
                  </div>
                </a>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-purple-900/20 bg-zinc-900/30 px-3 py-2.5">
      <p className="text-[10px] uppercase tracking-wide text-zinc-500">{label}</p>
      <p className={cn("mt-1 text-sm font-semibold text-zinc-100")}>{value}</p>
    </div>
  );
}

function formatListeners(value: number | null): string {
  if (value == null || value <= 0) return "—";
  return formatCompactNumber(value);
}

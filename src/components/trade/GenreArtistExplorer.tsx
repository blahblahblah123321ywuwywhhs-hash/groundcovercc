"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { ChevronDown, ExternalLink, Music2, RefreshCw } from "lucide-react";
import type { SpotifyBrowseArtist } from "@/lib/spotify/browse";
import { formatCompactNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

interface GenreOption {
  id: string;
  label: string;
}

interface GenreArtistExplorerProps {
  className?: string;
  compact?: boolean;
}

export function GenreArtistExplorer({ className, compact = false }: GenreArtistExplorerProps) {
  const [genres, setGenres] = useState<GenreOption[]>([]);
  const [genreId, setGenreId] = useState("hip-hop");
  const [artists, setArtists] = useState<SpotifyBrowseArtist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<"spotify" | "fallback" | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    fetch("/api/spotify/genres")
      .then((res) => res.json())
      .then((json: { genres?: GenreOption[] }) => {
        if (json.genres?.length) setGenres(json.genres);
      })
      .catch(() => {
        setGenres([
          { id: "hip-hop", label: "Hip-Hop" },
          { id: "trap", label: "Trap" },
          { id: "drill", label: "Drill" },
          { id: "r-n-b", label: "R&B" },
        ]);
      });
  }, []);

  const loadArtists = useCallback(async (nextGenreId: string) => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({ genre: nextGenreId });
      const response = await fetch(`/api/spotify/artists?${params.toString()}`);
      const json = (await response.json()) as {
        artists?: SpotifyBrowseArtist[];
        source?: "spotify" | "fallback";
        error?: string;
      };

      if (!response.ok) {
        throw new Error(json.error ?? "Failed to load artists");
      }

      setArtists(json.artists ?? []);
      setSource(json.source ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load artists");
      setArtists([]);
      setSource(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadArtists(genreId);
  }, [genreId, loadArtists]);

  const selectedLabel = genres.find((genre) => genre.id === genreId)?.label ?? "Hip-Hop";

  return (
    <section className={cn("rounded-xl border border-purple-900/25 bg-[#0a0a0f]", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-purple-900/25 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">Browse by genre</h2>
          <p className="text-xs text-zinc-500">
            Pick a genre — no Spotify login needed. Tap an artist to open their profile.
            {source === "fallback" ? " Showing demo artists until API keys are added." : ""}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="inline-flex min-w-[9rem] items-center justify-between gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/60 px-3 py-2 text-sm text-zinc-200"
            >
              {selectedLabel}
              <ChevronDown className="h-4 w-4 text-zinc-500" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-full z-20 mt-2 max-h-64 min-w-[10rem] overflow-y-auto rounded-xl border border-purple-900/25 bg-[#0a0a0f] shadow-xl">
                {genres.map((genre) => (
                  <button
                    key={genre.id}
                    type="button"
                    onClick={() => {
                      setGenreId(genre.id);
                      setMenuOpen(false);
                    }}
                    className={cn(
                      "block w-full px-3 py-2 text-left text-sm hover:bg-violet-500/10",
                      genreId === genre.id ? "text-violet-300" : "text-zinc-300",
                    )}
                  >
                    {genre.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => loadArtists(genreId)}
            disabled={loading}
            className="rounded-lg border border-purple-900/30 p-2 text-zinc-400 transition hover:text-zinc-200 disabled:opacity-50"
            aria-label="Refresh artists"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </button>
        </div>
      </div>

      {error && (
        <div className="mx-4 mt-3 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {error}
        </div>
      )}

      <div className={cn("px-4 py-3", compact ? "max-h-52 overflow-y-auto" : "")}>
        {loading && artists.length === 0 ? (
          <p className="py-6 text-center text-sm text-zinc-500">Loading artists…</p>
        ) : artists.length === 0 ? (
          <p className="py-6 text-center text-sm text-zinc-500">No artists found for this genre.</p>
        ) : (
          <div
            className={cn(
              "grid gap-2",
              compact ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
            )}
          >
            {artists.map((artist) => (
              <a
                key={artist.id}
                href={artist.url}
                target="_blank"
                rel="noreferrer"
                className="group flex items-center gap-3 rounded-lg border border-purple-900/20 bg-zinc-900/30 px-3 py-2.5 transition hover:border-violet-500/30 hover:bg-violet-500/5"
              >
                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-zinc-800">
                  {artist.imageUrl ? (
                    <Image
                      src={artist.imageUrl}
                      alt={artist.name}
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-zinc-500">
                      <Music2 className="h-4 w-4" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-zinc-100 group-hover:text-violet-200">
                    {artist.name}
                  </p>
                  <p className="truncate text-xs text-violet-300/80">{artist.genreLabel}</p>
                  {artist.followers != null && (
                    <p className="text-[11px] text-zinc-500">
                      {formatCompactNumber(artist.followers)} followers
                    </p>
                  )}
                </div>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-zinc-600 group-hover:text-violet-300" />
              </a>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

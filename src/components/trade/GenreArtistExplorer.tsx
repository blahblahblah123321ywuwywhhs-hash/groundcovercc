"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ChevronDown, Music2, RefreshCw } from "lucide-react";
import type { SpotifyBrowseArtist } from "@/lib/spotify/browse";
import { artistRoutePath } from "@/lib/spotify/artist-id";
import { cn } from "@/lib/utils";

interface GenreOption {
  id: string;
  label: string;
}

interface GenreArtistExplorerProps {
  className?: string;
  compact?: boolean;
}

const ARTIST_RING = "rgba(167,139,250,0.55)";
const ARTIST_GLOW = "rgba(139,92,246,0.4)";
const ARTIST_FILL =
  "radial-gradient(circle at 30% 28%, rgba(139,92,246,0.38), rgba(18,10,36,0.94) 72%)";

function artistInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

function ArtistBubble({ artist, size = "md" }: { artist: SpotifyBrowseArtist; size?: "sm" | "md" }) {
  const router = useRouter();
  const diameter = size === "sm" ? "4.25rem" : "5rem";
  const avatar = size === "sm" ? "h-7 w-7" : "h-8 w-8";

  return (
    <button
      type="button"
      onClick={() => router.push(artistRoutePath(artist))}
      title={`${artist.name} · ${artist.genreLabel}`}
      className="group flex shrink-0 flex-col items-center gap-1.5 text-center"
    >
      <div
        className="flex flex-col items-center justify-center rounded-full border transition-transform group-hover:scale-[1.05]"
        style={{
          width: diameter,
          height: diameter,
          borderColor: ARTIST_RING,
          background: ARTIST_FILL,
          boxShadow: `0 0 22px ${ARTIST_GLOW}, inset 0 0 14px rgba(255,255,255,0.04)`,
        }}
      >
        <div className={cn("relative overflow-hidden rounded-full bg-black/30", avatar)}>
          {artist.imageUrl ? (
            <Image
              src={artist.imageUrl}
              alt={artist.name}
              fill
              className="object-cover"
              unoptimized
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[10px] font-bold text-violet-200">
              {artistInitials(artist.name)}
            </div>
          )}
        </div>
      </div>
      <span
        className={cn(
          "max-w-[5rem] truncate font-medium text-zinc-200 group-hover:text-violet-200",
          size === "sm" ? "text-[10px]" : "text-[11px]",
        )}
      >
        {artist.name}
      </span>
      <span className="max-w-[5rem] truncate text-[10px] text-violet-300/70">{artist.genreLabel}</span>
    </button>
  );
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
    <section className={cn(compact ? "" : "rounded-xl border border-purple-900/25 bg-[#0a0a0f]", className)}>
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-3",
          compact ? "pb-2" : "border-b border-purple-900/25 px-4 py-3",
        )}
      >
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">Artists by genre</h2>
          <p className="text-xs text-zinc-500">
            Tap a circle for the artist profile
            {source === "fallback" ? " · demo artists until Premium + API keys" : ""}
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
        <div
          className={cn(
            "rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-300",
            compact ? "mb-2" : "mx-4 mt-3",
          )}
        >
          {error}
        </div>
      )}

      <div className={cn(compact ? "" : "px-4 py-3")}>
        {loading && artists.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-4 text-sm text-zinc-500">
            <Music2 className="h-4 w-4 animate-pulse" />
            Loading artists…
          </div>
        ) : artists.length === 0 ? (
          <p className="py-4 text-center text-sm text-zinc-500">No artists found for this genre.</p>
        ) : (
          <div
            className={cn(
              "flex gap-4 pb-1",
              compact
                ? "scrollbar-none overflow-x-auto"
                : "flex-wrap justify-center sm:justify-start",
            )}
          >
            {artists.map((artist) => (
              <ArtistBubble key={artist.id} artist={artist} size={compact ? "sm" : "md"} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

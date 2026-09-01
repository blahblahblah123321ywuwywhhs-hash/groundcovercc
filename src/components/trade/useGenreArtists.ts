"use client";

import { useCallback, useEffect, useState } from "react";
import type { SpotifyBrowseArtist } from "@/lib/spotify/browse";

interface GenreOption {
  id: string;
  label: string;
}

export function useGenreArtists(initialGenreId = "hip-hop") {
  const [genres, setGenres] = useState<GenreOption[]>([]);
  const [genreId, setGenreId] = useState(initialGenreId);
  const [artists, setArtists] = useState<SpotifyBrowseArtist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<"spotify" | "fallback" | null>(null);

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
      const params = new URLSearchParams({ genre: nextGenreId, limit: "24" });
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

  return {
    genres,
    genreId,
    setGenreId,
    artists,
    loading,
    error,
    source,
    selectedLabel,
    reload: () => loadArtists(genreId),
  };
}

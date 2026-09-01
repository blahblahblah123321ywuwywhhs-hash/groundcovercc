export interface SpotifyGenreOption {
  id: string;
  label: string;
  searchQuery: string;
  /** Match Spotify artist genre tags (case-insensitive substring). */
  matchGenres: string[];
}

export const SPOTIFY_GENRE_OPTIONS: SpotifyGenreOption[] = [
  {
    id: "hip-hop",
    label: "Hip-Hop",
    searchQuery: "hip hop rapper",
    matchGenres: ["hip hop", "rap"],
  },
  {
    id: "trap",
    label: "Trap",
    searchQuery: "trap rapper",
    matchGenres: ["trap"],
  },
  {
    id: "drill",
    label: "Drill",
    searchQuery: "drill rapper",
    matchGenres: ["drill"],
  },
  {
    id: "r-n-b",
    label: "R&B",
    searchQuery: "r&b singer",
    matchGenres: ["r&b", "neo soul", "soul"],
  },
  {
    id: "pop-rap",
    label: "Pop Rap",
    searchQuery: "pop rap artist",
    matchGenres: ["pop rap", "pop"],
  },
  {
    id: "alternative",
    label: "Alternative",
    searchQuery: "alternative hip hop",
    matchGenres: ["alternative hip hop", "experimental hip hop", "abstract hip hop"],
  },
  {
    id: "latin",
    label: "Latin",
    searchQuery: "latin urban rapper",
    matchGenres: ["latin", "reggaeton", "urbano latino"],
  },
  {
    id: "country",
    label: "Country",
    searchQuery: "country artist",
    matchGenres: ["country", "country rap"],
  },
];

export function getSpotifyGenreOption(id: string | null | undefined): SpotifyGenreOption {
  return SPOTIFY_GENRE_OPTIONS.find((option) => option.id === id) ?? SPOTIFY_GENRE_OPTIONS[0]!;
}

export function artistMatchesGenre(genres: string[], option: SpotifyGenreOption): boolean {
  const normalized = genres.map((genre) => genre.toLowerCase());
  return option.matchGenres.some((needle) =>
    normalized.some((genre) => genre.includes(needle)),
  );
}

export function primaryGenreLabel(genres: string[]): string {
  if (genres.length === 0) return "Artist";
  const formatted = genres[0]!
    .split(" ")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
  return formatted;
}

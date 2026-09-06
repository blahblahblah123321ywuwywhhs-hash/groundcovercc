export type PersonKind = "artist" | "celebrity" | "meme";

export interface PersonMetric {
  label: string;
  value: string;
}

export interface PersonLink {
  label: string;
  url: string;
}

export interface PersonCatalogEntry {
  id: string;
  kind: PersonKind;
  name: string;
  handle?: string;
  imageUrl?: string | null;
  tagline: string;
  synopsis: string;
  tags: string[];
  metrics: PersonMetric[];
  links: PersonLink[];
  spotifyId?: string;
  verified: boolean;
  unofficial?: boolean;
}

export interface PersonDetail extends PersonCatalogEntry {
  relatedIds: string[];
}

export const PERSON_KIND_LABELS: Record<PersonKind, string> = {
  artist: "Artist",
  celebrity: "Celebrity",
  meme: "Meme / viral",
};

export const PERSON_KIND_COLORS: Record<PersonKind, string> = {
  artist: "text-zinc-300 bg-zinc-800/60 border-zinc-600/50",
  celebrity: "text-amber-200 bg-amber-500/15 border-amber-500/30",
  meme: "text-sky-300 bg-sky-500/15 border-sky-500/30",
};

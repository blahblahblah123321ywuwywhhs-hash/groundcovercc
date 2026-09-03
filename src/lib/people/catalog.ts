import type { PersonCatalogEntry, PersonDetail, PersonKind } from "@/lib/people/types";

const CATALOG: PersonCatalogEntry[] = [
  {
    id: "artist-drake",
    kind: "artist",
    name: "Drake",
    handle: "DrakeOfficial",
    tagline: "Toronto's chart architect",
    synopsis:
      "Melodic rap and R&B hooks turned diary-level vulnerability into a decade of global dominance — the bridge between hip-hop and pop radio.",
    tags: ["Hip-hop", "R&B", "OVO", "Chart hits"],
    metrics: [
      { label: "Monthly listeners", value: "85M+" },
      { label: "Genre", value: "Hip-hop / R&B" },
    ],
    links: [{ label: "Spotify", url: "https://open.spotify.com/artist/3TVXtAsR1Inumwj472S9r4" }],
    spotifyId: "3TVXtAsR1Inumwj472S9r4",
    verified: true,
  },
  {
    id: "artist-doja-cat",
    kind: "artist",
    name: "Doja Cat",
    handle: "DojaCat",
    tagline: "Internet-era pop chameleon",
    synopsis:
      "Meme-native humor meets sharp pop-rap songwriting — she turns viral moments into fully realized records.",
    tags: ["Pop rap", "Internet culture", "Dance"],
    metrics: [
      { label: "Monthly listeners", value: "70M+" },
      { label: "Genre", value: "Pop / rap" },
    ],
    links: [{ label: "Spotify", url: "https://open.spotify.com/artist/5cj0lLjcoR7YOSRnhm9tYW" }],
    spotifyId: "5cj0lLjcoR7YOSRnhm9tYW",
    verified: true,
  },
  {
    id: "celebrity-taylor-swift",
    kind: "celebrity",
    name: "Taylor Swift",
    handle: "TaylorSwift13",
    tagline: "Era-defining pop auteur",
    synopsis:
      "From country prodigy to stadium pop strategist — each album cycle is a fully art-directed world with fan economies built in.",
    tags: ["Pop", "Culture", "Stadium tours", "Fandom"],
    metrics: [
      { label: "Eras impact", value: "Global" },
      { label: "Fan economy", value: "Massive" },
    ],
    links: [{ label: "Official site", url: "https://www.taylorswift.com" }],
    verified: true,
    unofficial: true,
  },
  {
    id: "celebrity-lebron-james",
    kind: "celebrity",
    name: "LeBron James",
    handle: "KingJames",
    tagline: "Basketball + business empire",
    synopsis:
      "Athlete, producer, investor — turned longevity on the court into a multi-decade personal brand that transcends sports.",
    tags: ["NBA", "Sports", "Media", "Business"],
    metrics: [
      { label: "Career", value: "20+ seasons" },
      { label: "Reach", value: "Global sports" },
    ],
    links: [{ label: "Instagram", url: "https://www.instagram.com/kingjames/" }],
    verified: true,
    unofficial: true,
  },
  {
    id: "celebrity-mrbeast",
    kind: "celebrity",
    name: "MrBeast",
    handle: "MrBeast",
    tagline: "Scale-first creator",
    synopsis:
      "Built YouTube's biggest stunt economy — philanthropy, games, and brand deals at a scale that rewrote creator business models.",
    tags: ["YouTube", "Creator economy", "Philanthropy"],
    metrics: [
      { label: "Subscribers", value: "300M+" },
      { label: "Format", value: "High-budget stunts" },
    ],
    links: [{ label: "YouTube", url: "https://www.youtube.com/@MrBeast" }],
    verified: true,
    unofficial: true,
  },
  {
    id: "celebrity-kim-kardashian",
    kind: "celebrity",
    name: "Kim Kardashian",
    handle: "KimKardashian",
    tagline: "Reality-to-empire operator",
    synopsis:
      "Turned visibility into SKIMS, media deals, and law-school reinvention — a masterclass in monetizing attention.",
    tags: ["Reality TV", "Beauty", "Business"],
    metrics: [
      { label: "Brands", value: "SKIMS / SKKN" },
      { label: "Reach", value: "Global pop culture" },
    ],
    links: [{ label: "Instagram", url: "https://www.instagram.com/kimkardashian/" }],
    verified: true,
    unofficial: true,
  },
  {
    id: "meme-hawk-tuah",
    kind: "meme",
    name: "Haliey Welch",
    handle: "HawkTuah",
    tagline: "Viral moment → merch cycle",
    synopsis:
      "A single street interview clip became a nationwide meme — then coins, podcasts, and the full modern fame pipeline in weeks.",
    tags: ["Viral clip", "Meme coin narrative", "Podcast"],
    metrics: [
      { label: "Peak velocity", value: "Days" },
      { label: "Origin", value: "Street interview" },
    ],
    links: [],
    verified: false,
    unofficial: true,
  },
  {
    id: "meme-kai-cenat",
    kind: "meme",
    name: "Kai Cenat",
    handle: "KaiCenat",
    tagline: "Streamer-as-stadium",
    synopsis:
      "Twitch streams that feel like live events — riots, celebrity drop-ins, and chaos as a repeatable content format.",
    tags: ["Twitch", "Streaming", "Gen Z culture"],
    metrics: [
      { label: "Platform", value: "Twitch" },
      { label: "Format", value: "IRL / subathons" },
    ],
    links: [{ label: "Twitch", url: "https://www.twitch.tv/kaicenat" }],
    verified: true,
    unofficial: true,
  },
  {
    id: "meme-ishowspeed",
    kind: "meme",
    name: "IShowSpeed",
    handle: "IShowSpeed",
    tagline: "Raw energy export",
    synopsis:
      "Hyperactive streaming crossed borders — football reactions, music snippets, and meme clips that travel faster than traditional media.",
    tags: ["YouTube", "Streaming", "Global memes"],
    metrics: [
      { label: "Audience", value: "Global youth" },
      { label: "Style", value: "High-energy clips" },
    ],
    links: [{ label: "YouTube", url: "https://www.youtube.com/@IShowSpeed" }],
    verified: true,
    unofficial: true,
  },
  {
    id: "meme-skibidi",
    kind: "meme",
    name: "Skibidi Toilet",
    handle: "Skibidi",
    tagline: "Gen Alpha surrealism",
    synopsis:
      "Nonsense CGI battles became a language for a generation — proof that narrative logic matters less than remix velocity.",
    tags: ["YouTube", "Gen Alpha", "Surreal memes"],
    metrics: [
      { label: "Format", value: "Short episodic" },
      { label: "Fandom", value: "Hyper-engaged kids" },
    ],
    links: [],
    verified: false,
    unofficial: true,
  },
  {
    id: "meme-paul-golan",
    kind: "meme",
    name: "Paul Golan",
    handle: "MemeTrader",
    tagline: "Chart-post personality",
    synopsis:
      "Archetype of the meme-market commentator — wins, losses, and hot takes packaged for timeline engagement.",
    tags: ["Crypto Twitter", "Meme coins", "KOL energy"],
    metrics: [
      { label: "Niche", value: "Meme trading" },
      { label: "Content", value: "PnL posts" },
    ],
    links: [],
    verified: false,
    unofficial: true,
  },
  {
    id: "celebrity-travis-scott",
    kind: "celebrity",
    name: "Travis Scott",
    handle: "TravisScott",
    tagline: "Festival-grade brand",
    synopsis:
      "Music, merch drops, and live spectacle fused into a single aesthetic — Astroworld energy as a permanent lifestyle brand.",
    tags: ["Hip-hop", "Fashion", "Live events"],
    metrics: [
      { label: "Monthly listeners", value: "75M+" },
      { label: "Brand", value: "Cactus Jack" },
    ],
    links: [{ label: "Spotify", url: "https://open.spotify.com/artist/0Y5tJX1MQlPlqiwlOH1tJY" }],
    spotifyId: "0Y5tJX1MQlPlqiwlOH1tJY",
    verified: true,
    unofficial: true,
  },
];

export function listPeopleCatalog(kind?: PersonKind): PersonCatalogEntry[] {
  if (!kind) return [...CATALOG];
  return CATALOG.filter((entry) => entry.kind === kind);
}

export function searchPeopleCatalog(query: string, kind?: PersonKind): PersonCatalogEntry[] {
  const needle = query.trim().toLowerCase();
  const pool = listPeopleCatalog(kind);
  if (!needle) return pool;

  return pool.filter((entry) => {
    const haystack = [
      entry.name,
      entry.handle ?? "",
      entry.tagline,
      entry.synopsis,
      ...entry.tags,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(needle);
  });
}

export function getPersonById(personId: string): PersonDetail | null {
  const entry = CATALOG.find((item) => item.id === personId);
  if (!entry) return null;

  const relatedIds = CATALOG.filter(
    (item) => item.id !== entry.id && item.kind === entry.kind,
  )
    .slice(0, 4)
    .map((item) => item.id);

  return { ...entry, relatedIds };
}

export function personRoutePath(personId: string): string {
  return `/people/${personId}`;
}

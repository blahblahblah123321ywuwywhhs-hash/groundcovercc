export interface ArtistSynopsis {
  headline: string;
  summary: string;
  style: string[];
  era: string;
  signature: string;
}

const SYNOPSIS_BY_SPOTIFY_ID: Record<string, ArtistSynopsis> = {
  "3TVXtAsR1Inumwj472S9r4": {
    headline: "Toronto's chart architect",
    summary:
      "Drake turned introspective rap into stadium pop — blending R&B melody, club-ready hooks, and diary-level vulnerability across more than a decade of dominance. He helped define the sound of 2010s hip-hop by rapping and singing in the same breath, turning personal relationships, fame, and hometown pride into global anthems.",
    style: ["Melodic rap", "R&B hooks", "Emotional storytelling", "Club crossover"],
    era: "2009–present · OVO / Young Money era",
    signature:
      "Slow-burning beats, sing-rap cadences, and hooks built for both headphones and arenas.",
  },
  "0Y5tJX1MQlPlqiwlOH1tJY": {
    headline: "Psychedelic trap showman",
    summary:
      "Travis Scott built a universe around distorted 808s, auto-tuned hooks, and live-show spectacle. His music feels like a rollercoaster — dark, hypnotic production paired with chant-along choruses that turned festival stages into mosh pits.",
    style: ["Psychedelic trap", "Auto-tune", "Arena energy", "Cinematic drops"],
    era: "2013–present · Astroworld era",
    signature: "Layered ad-libs, beat switches, and crowd-first choruses.",
  },
  "1RyvyyVT3fQ22Safk25fNX": {
    headline: "Auto-tune trap pioneer",
    summary:
      "Future reshaped rap's emotional palette by making heartbreak, excess, and late-night confessionals sound like luxury trap. His melodic mumble and prolific output influenced a generation of artists who rap like they're singing through smoke.",
    style: ["Melodic trap", "Auto-tune", "Mood rap", "Club melancholy"],
    era: "2010–present · Pluto / DS2 era",
    signature: "Slurred melodies over icy, rattling 808 production.",
  },
  "5cj0lLjcoR7YOSRnhm9tYW": {
    headline: "Internet-era pop chameleon",
    summary:
      "Doja Cat moves between pop, rap, R&B, and dance with meme-native humor and sharp songwriting. She turns viral moments into fully realized records — playful on the surface, precise in the pocket.",
    style: ["Pop rap", "R&B", "Dance crossover", "Internet humor"],
    era: "2018–present · Planet Her era",
    signature: "Genre-hopping hooks with confident, conversational delivery.",
  },
  "7tYKF4w9nC0yJhJlR1XxXx": {
    headline: "Alt-R&B confessionalist",
    summary:
      "SZA writes like a diary set to slow-burning production — honest, awkward, romantic, and self-aware. She helped push R&B into alt-indie spaces with songs about insecurity, desire, and healing that feel painfully specific.",
    style: ["Alt-R&B", "Neo soul", "Confessional lyrics", "Minimal grooves"],
    era: "2017–present · Ctrl / SOS era",
    signature: "Breathy vocals, conversational phrasing, and emotional specificity.",
  },
  "0MhH20ps8UKybbRTHOPFkb": {
    headline: "Brooklyn drill ambassador",
    summary:
      "Pop Smoke brought Brooklyn drill to the mainstream with a deep, commanding voice and swagger that felt larger than life. His music paired UK-influenced drill drums with NYC bravado, creating a sound that exploded globally in a tragically short run.",
    style: ["Drill", "NY swagger", "Deep vocals", "Club-ready hooks"],
    era: "2019–2020 · Meet the Woo era",
    signature: "Gravelly delivery over sliding 808s and menacing melodies.",
  },
  "4q3ewBCX7sLwd24euu5DfX": {
    headline: "Global reggaeton superstar",
    summary:
      "Bad Bunny broke language barriers by making reggaeton and Latin trap feel boundless — fashion-forward, politically aware, and constantly evolving. He treats albums like worlds, shifting from party records to introspective song cycles without losing momentum.",
    style: ["Reggaeton", "Latin trap", "Pop crossover", "Cultural commentary"],
    era: "2017–present · X 100PRE / Un Verano era",
    signature: "Loose, melodic flow over dembow and trap-influenced production.",
  },
  "4V8LLVI7PbaPR0K2TGSxFF": {
    headline: "Alternative hip-hop auteur",
    summary:
      "Tyler, The Creator evolved from shock-rap provocateur to orchestral pop-rap composer. His albums are fully art-directed statements — colorful, sarcastic, tender, and increasingly lush — with production as distinctive as his voice.",
    style: ["Alternative hip hop", "Neo-soul", "Concept albums", "Self-produced"],
    era: "2011–present · Flower Boy / Igor era",
    signature: "Wry storytelling, jazz chords, and bold sonic left turns.",
  },
  "5f7VJjfbwm532GiveGC0ZK": {
    headline: "Atlanta trap heavyweight",
    summary:
      "Lil Baby turned street reportage into polished trap anthems with a fast, melodic flow and clear enunciation. He documents Atlanta life with urgency while stacking hits built for cars, clubs, and streaming playlists alike.",
    style: ["Trap", "Melodic flow", "Street narrative", "Hook-driven"],
    era: "2017–present · My Turn / It's Only Me era",
    signature: "Relentless cadence and conversational realism over modern trap.",
  },
  "4oUHIQIBe0LHzYfvXn4Tcy": {
    headline: "Country-pop stadium voice",
    summary:
      "Morgan Wallen fused small-town country storytelling with modern pop and hip-hop cadences, becoming one of the biggest streaming forces in Nashville. His songs balance bar-room singalongs with radio-ready hooks.",
    style: ["Country pop", "Bro-country", "Story songs", "Radio hooks"],
    era: "2018–present · Dangerous era",
    signature: "Raspy vocals, heartland imagery, and playlist-friendly choruses.",
  },
};

function genericSynopsis(name: string, genres: string[]): ArtistSynopsis {
  const genreText = genres.length > 0 ? genres.slice(0, 3).join(", ") : "contemporary music";
  return {
    headline: `${name} in focus`,
    summary: `${name} works across ${genreText}, blending vocal identity with production choices that define their lane. This profile summarizes their musical role — how they write, what they emphasize, and why listeners follow their catalog.`,
    style: genres.length > 0 ? genres.slice(0, 4).map((g) => g.replace(/\b\w/g, (c) => c.toUpperCase())) : ["Hip-hop", "Pop", "R&B"],
    era: "Active · streaming era",
    signature: "Distinct vocal tone and recurring themes across singles and albums.",
  };
}

export function getArtistSynopsis(
  spotifyId: string,
  name: string,
  genres: string[] = [],
): ArtistSynopsis {
  return SYNOPSIS_BY_SPOTIFY_ID[spotifyId] ?? genericSynopsis(name, genres);
}

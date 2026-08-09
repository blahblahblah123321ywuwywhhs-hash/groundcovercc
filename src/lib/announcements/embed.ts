export interface MediaEmbed {
  provider: "youtube" | "twitch" | "link";
  embedUrl: string | null;
  watchUrl: string;
}

function parseYoutubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) {
      return parsed.pathname.slice(1) || null;
    }
    if (parsed.hostname.includes("youtube.com")) {
      if (parsed.pathname.startsWith("/embed/")) {
        return parsed.pathname.split("/")[2] ?? null;
      }
      if (parsed.pathname.startsWith("/live/")) {
        return parsed.pathname.split("/")[2] ?? null;
      }
      return parsed.searchParams.get("v");
    }
  } catch {
    return null;
  }
  return null;
}

function parseTwitchChannel(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.includes("twitch.tv")) return null;
    const parts = parsed.pathname.split("/").filter(Boolean);
    if (parts[0] === "videos") return null;
    return parts[0] ?? null;
  } catch {
    return null;
  }
}

export function resolveMediaEmbed(url: string, isLive = false): MediaEmbed {
  const youtubeId = parseYoutubeId(url);
  if (youtubeId) {
    return {
      provider: "youtube",
      embedUrl: `https://www.youtube.com/embed/${youtubeId}${isLive ? "?autoplay=0" : ""}`,
      watchUrl: url,
    };
  }

  const twitchChannel = parseTwitchChannel(url);
  if (twitchChannel) {
    const parent =
      typeof window !== "undefined" ? window.location.hostname : "localhost";
    return {
      provider: "twitch",
      embedUrl: `https://player.twitch.tv/?channel=${twitchChannel}&parent=${parent}`,
      watchUrl: url,
    };
  }

  return {
    provider: "link",
    embedUrl: null,
    watchUrl: url,
  };
}

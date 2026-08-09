import { ExternalLink } from "lucide-react";

interface ProfileSocialLinksProps {
  twitter?: string | null;
  instagram?: string | null;
  soundcloud?: string | null;
  spotify?: string | null;
}

const LINKS = [
  { key: "instagram", label: "Instagram" },
  { key: "soundcloud", label: "SoundCloud" },
  { key: "spotify", label: "Spotify" },
  { key: "twitter", label: "X" },
] as const;

function hrefFor(key: (typeof LINKS)[number]["key"], props: ProfileSocialLinksProps): string | null {
  const value = props[key];
  if (!value) return null;
  if (key === "twitter" && value.startsWith("@")) {
    return `https://x.com/${value.slice(1)}`;
  }
  return value;
}

export function ProfileSocialLinks(props: ProfileSocialLinksProps) {
  const items = LINKS.map(({ key, label }) => ({
    key,
    label,
    href: hrefFor(key, props),
  })).filter((item): item is typeof item & { href: string } => Boolean(item.href));

  if (items.length === 0) return null;

  return (
    <div className="mb-5 flex flex-wrap gap-2">
      {items.map(({ key, label, href }) => (
        <a
          key={key}
          href={href}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-1.5 rounded-lg border border-purple-900/30 bg-zinc-900/50 px-3 py-2 text-xs text-zinc-300 transition hover:border-violet-500/40 hover:text-violet-200"
        >
          {label}
          <ExternalLink className="h-3 w-3 opacity-60" />
        </a>
      ))}
    </div>
  );
}

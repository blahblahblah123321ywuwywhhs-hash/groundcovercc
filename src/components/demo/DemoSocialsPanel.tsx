"use client";

import { ExternalLink, Globe, MessageCircle, Music2 } from "lucide-react";
import { cn } from "@/lib/utils";

const SOCIALS = [
  {
    label: "X / Twitter",
    href: "https://x.com/groundcover",
    icon: ExternalLink,
  },
  {
    label: "Telegram",
    href: "https://t.me/groundcover",
    icon: MessageCircle,
  },
  {
    label: "Website",
    href: "https://groundcover.app",
    icon: Globe,
  },
  {
    label: "Spotify",
    href: "https://open.spotify.com",
    icon: Music2,
  },
] as const;

interface DemoSocialsPanelProps {
  className?: string;
}

export function DemoSocialsPanel({ className }: DemoSocialsPanelProps) {
  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-col justify-center rounded-lg border border-purple-900/25 bg-[#0a0a0f] p-2",
        className,
      )}
    >
      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-500">Socials</p>
      <div className="grid grid-cols-2 gap-1">
        {SOCIALS.map(({ label, href, icon: Icon }) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-purple-900/25 bg-zinc-900/40 px-2 py-1.5 text-[10px] text-zinc-300 transition hover:border-violet-500/30 hover:text-violet-200"
          >
            <Icon className="h-3 w-3 shrink-0 text-violet-400" />
            <span className="truncate">{label}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

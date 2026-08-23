"use client";

import { Globe, MessageCircle, Music2 } from "lucide-react";
import { cn } from "@/lib/utils";

const SOCIALS = [
  { label: "X", href: "https://x.com/groundcover", icon: XIcon },
  { label: "Telegram", href: "https://t.me/groundcover", icon: MessageCircle },
  { label: "Website", href: "https://groundcover.app", icon: Globe },
  { label: "Spotify", href: "https://open.spotify.com", icon: Music2 },
] as const;

interface DemoSocialsPanelProps {
  className?: string;
}

export function DemoSocialsPanel({ className }: DemoSocialsPanelProps) {
  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-col justify-end rounded-lg border border-purple-900/25 bg-[#0a0a0f]",
        className,
      )}
    >
      <div className="border-t border-zinc-600/50 px-2 py-2">
        <div className="flex items-center justify-center gap-2">
          {SOCIALS.map(({ label, href, icon: Icon }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noreferrer"
              aria-label={label}
              title={label}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-purple-900/30 bg-zinc-900/50 text-violet-300 transition hover:border-violet-500/40 hover:bg-violet-500/10 hover:text-violet-200"
            >
              <Icon className="h-4 w-4" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

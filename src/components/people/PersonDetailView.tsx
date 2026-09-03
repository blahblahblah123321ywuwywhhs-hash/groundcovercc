"use client";

import Link from "next/link";
import { ArrowLeft, ExternalLink, Lock, Music2 } from "lucide-react";
import type { PersonDetail } from "@/lib/people/types";
import { PERSON_KIND_COLORS, PERSON_KIND_LABELS } from "@/lib/people/types";
import { getPersonById, personRoutePath } from "@/lib/people/catalog";
import { cn } from "@/lib/utils";

interface PersonDetailViewProps {
  person: PersonDetail;
}

function personInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

export function PersonDetailView({ person }: PersonDetailViewProps) {
  const related = person.relatedIds
    .map((id) => getPersonById(id))
    .filter((entry): entry is PersonDetail => entry != null);

  return (
    <div className="mx-auto w-full max-w-3xl pb-10">
      <Link
        href="/people"
        className="mb-4 inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-zinc-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to people preview
      </Link>

      <div className="mb-4 rounded-2xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-100/90">
        <div className="flex items-start gap-2">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          <p>Hidden preview profile — not public in navigation or market yet.</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-purple-900/25 bg-[#0a0a0f]">
        <div className="relative h-40 bg-gradient-to-br from-violet-900/40 via-[#120818] to-sky-900/20 sm:h-48" />

        <div className="px-5 pb-6 sm:px-6">
          <div className="-mt-12 mb-5 flex flex-wrap items-end gap-4">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-[#0a0a0f] bg-zinc-900 text-2xl font-semibold text-zinc-300 shadow-xl">
              {person.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={person.imageUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                personInitials(person.name)
              )}
            </div>
            <div className="min-w-0 pb-1">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide",
                    PERSON_KIND_COLORS[person.kind],
                  )}
                >
                  {PERSON_KIND_LABELS[person.kind]}
                </span>
                {person.unofficial && (
                  <span className="rounded-full border border-zinc-700/60 px-2.5 py-1 text-[10px] text-zinc-500">
                    Community / unofficial
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-semibold text-zinc-50 sm:text-3xl">{person.name}</h1>
              {person.handle && <p className="mt-1 text-sm text-zinc-500">@{person.handle}</p>}
              <p className="mt-2 text-sm text-violet-300/90">{person.tagline}</p>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-zinc-300">{person.synopsis}</p>

          {person.metrics.length > 0 && (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {person.metrics.map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-xl border border-purple-900/20 bg-zinc-900/40 px-4 py-3"
                >
                  <p className="text-[10px] uppercase tracking-wide text-zinc-500">{metric.label}</p>
                  <p className="mt-1 text-sm font-medium text-zinc-100">{metric.value}</p>
                </div>
              ))}
            </div>
          )}

          {person.tags.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {person.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-purple-900/20 bg-zinc-900/50 px-3 py-1 text-xs text-zinc-400"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-2">
            {person.spotifyId && (
              <Link
                href={`/artist/${person.spotifyId}`}
                className="inline-flex items-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/60 px-3 py-2 text-sm text-zinc-300 transition hover:border-violet-500/40 hover:text-zinc-100"
              >
                <Music2 className="h-4 w-4" />
                Full artist page
              </Link>
            )}
            {person.links.map((link) => (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-purple-900/30 bg-zinc-900/60 px-3 py-2 text-sm text-zinc-300 transition hover:border-violet-500/40 hover:text-zinc-100"
              >
                <ExternalLink className="h-4 w-4" />
                {link.label}
              </a>
            ))}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <div className="mt-6">
          <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-zinc-500">
            More {PERSON_KIND_LABELS[person.kind].toLowerCase()}s
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {related.map((entry) => (
              <Link
                key={entry.id}
                href={personRoutePath(entry.id)}
                className="rounded-xl border border-purple-900/20 bg-[#0a0a0f] px-4 py-3 transition hover:border-violet-500/30"
              >
                <p className="font-medium text-zinc-100">{entry.name}</p>
                <p className="mt-1 line-clamp-2 text-sm text-zinc-500">{entry.tagline}</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

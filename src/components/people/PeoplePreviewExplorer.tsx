"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Lock, Search, Sparkles } from "lucide-react";
import type { PersonCatalogEntry, PersonKind } from "@/lib/people/types";
import { PERSON_KIND_COLORS, PERSON_KIND_LABELS } from "@/lib/people/types";
import { personRoutePath } from "@/lib/people/catalog";
import { BRAND_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

const KIND_FILTERS: Array<{ id: PersonKind | "all"; label: string }> = [
  { id: "all", label: "All" },
  { id: "artist", label: "Artists" },
  { id: "celebrity", label: "Celebrities" },
  { id: "meme", label: "Meme / viral" },
];

function personInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

export function PeoplePreviewExplorer() {
  const [people, setPeople] = useState<PersonCatalogEntry[]>([]);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<PersonKind | "all">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPeople = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (kind !== "all") params.set("kind", kind);
      if (query.trim()) params.set("q", query.trim());

      const endpoint = query.trim()
        ? `/api/people/search?${params.toString()}`
        : `/api/people?${params.toString()}`;

      const response = await fetch(endpoint);
      const json = (await response.json()) as { people?: PersonCatalogEntry[]; error?: string };
      if (!response.ok) throw new Error(json.error ?? "Could not load people.");
      setPeople(json.people ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load people.");
      setPeople([]);
    } finally {
      setLoading(false);
    }
  }, [kind, query]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadPeople();
    }, query.trim() ? 250 : 0);
    return () => clearTimeout(timer);
  }, [loadPeople, query]);

  const counts = useMemo(() => {
    return {
      artist: people.filter((entry) => entry.kind === "artist").length,
      celebrity: people.filter((entry) => entry.kind === "celebrity").length,
      meme: people.filter((entry) => entry.kind === "meme").length,
    };
  }, [people]);

  return (
    <div className="mx-auto w-full max-w-5xl pb-10">
      <div className="mb-6 rounded-2xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-100/90">
        <div className="flex items-start gap-2">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
import { BRAND_NAME } from "@/lib/constants";
            meme-famous profiles share one model here until you are ready to ship publicly.
          </p>
        </div>
      </div>

      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-zinc-500">Preview</p>
          <h1 className="text-2xl font-semibold text-zinc-50">People</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Unified profiles for musicians, celebrities, and viral figures.
          </p>
        </div>
        <Link
          href="/people-preview-access"
          className="text-xs text-zinc-500 hover:text-zinc-300"
        >
          Re-enter preview password
        </Link>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {KIND_FILTERS.map((filter) => (
          <button
            key={filter.id}
            type="button"
            onClick={() => setKind(filter.id)}
            className={cn(
              "rounded-full px-3 py-1.5 text-sm transition",
              kind === filter.id
                ? "bg-violet-500 text-black"
                : "text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-200",
            )}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <div className="relative mb-5">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search people, tags, or narratives…"
          className="w-full rounded-xl border border-purple-900/30 bg-zinc-900/60 py-3 pl-10 pr-4 text-sm text-zinc-100 outline-none focus:border-violet-500/40"
        />
      </div>

      {!loading && !query.trim() && kind === "all" && (
        <div className="mb-5 flex flex-wrap gap-2 text-xs text-zinc-500">
          <span className="rounded-full bg-zinc-900/80 px-3 py-1">{counts.artist} artists</span>
          <span className="rounded-full bg-zinc-900/80 px-3 py-1">{counts.celebrity} celebrities</span>
          <span className="rounded-full bg-zinc-900/80 px-3 py-1">{counts.meme} meme / viral</span>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center text-sm text-zinc-500">Loading people…</div>
      ) : people.length === 0 ? (
        <div className="py-16 text-center text-sm text-zinc-500">No people match that search.</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {people.map((person) => (
            <Link
              key={person.id}
              href={personRoutePath(person.id)}
              className="group rounded-2xl border border-purple-900/25 bg-[#0a0a0f] p-4 transition hover:border-violet-500/30 hover:bg-[#0d0d14]"
            >
              <div className="mb-3 flex items-start gap-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-zinc-700/60 bg-zinc-900 text-sm font-semibold text-zinc-300">
                  {person.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={person.imageUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    personInitials(person.name)
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-base font-semibold text-zinc-100">{person.name}</h2>
                    {person.unofficial && (
                      <span className="rounded-full border border-zinc-700/60 px-2 py-0.5 text-[10px] text-zinc-500">
                        Unofficial
                      </span>
                    )}
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-zinc-500">{person.tagline}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <span
                  className={cn(
                    "rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide",
                    PERSON_KIND_COLORS[person.kind],
                  )}
                >
                  {PERSON_KIND_LABELS[person.kind]}
                </span>
                {person.tags.slice(0, 2).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-zinc-900/80 px-2 py-0.5 text-[10px] text-zinc-500"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="mt-8 rounded-2xl border border-purple-900/20 bg-zinc-950/60 p-4 text-sm text-zinc-500">
        <div className="mb-2 flex items-center gap-2 text-zinc-400">
          <Sparkles className="h-4 w-4" />
          <span className="font-medium">What ships later</span>
        </div>
        <p>
          Market bubbles, search tabs, and token links stay off until you are ready. This preview is
          the data model and profile UX only.
        </p>
      </div>
    </div>
  );
}

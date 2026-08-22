"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { DICTIONARY_TERMS } from "@/lib/dictionary/terms";

export function DictionaryPanel({ embedded = false }: { embedded?: boolean }) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<string | null>(DICTIONARY_TERMS[0]?.term ?? null);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return DICTIONARY_TERMS;
    return DICTIONARY_TERMS.filter(
      (item) =>
        item.term.toLowerCase().includes(normalized) ||
        item.definition.toLowerCase().includes(normalized),
    );
  }, [query]);

  return (
    <div className="space-y-4">
      {!embedded && (
        <div>
          <h1 className="text-xl font-semibold text-zinc-100">Dictionary</h1>
          <p className="text-sm text-zinc-500">
            Memecoin and trading terms explained in plain language.
          </p>
        </div>
      )}

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search terms..."
          className="w-full rounded-lg border border-purple-900/30 bg-zinc-900/70 py-2 pl-10 pr-4 text-sm text-zinc-100 outline-none transition focus:border-violet-500/50"
        />
      </div>

      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-purple-900/25 bg-[#0a0a0f] px-4 py-8 text-center text-sm text-zinc-500">
            No terms match your search.
          </div>
        ) : (
          filtered.map((item) => {
            const isOpen = expanded === item.term;
            return (
              <div
                key={item.term}
                className="rounded-xl border border-purple-900/25 bg-[#0a0a0f]"
              >
                <button
                  type="button"
                  onClick={() => setExpanded(isOpen ? null : item.term)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left"
                >
                  <span className="font-medium text-violet-200">{item.term}</span>
                  <span className="text-xs text-zinc-500">{isOpen ? "−" : "+"}</span>
                </button>
                {isOpen && (
                  <div className="border-t border-purple-900/20 px-4 py-3 text-sm leading-relaxed text-zinc-400">
                    {item.definition}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

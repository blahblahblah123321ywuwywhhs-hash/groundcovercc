"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { REFRESH_INTERVAL_MS } from "@/lib/constants";
import type { TokenRow } from "@/lib/types";
import { GenreArtistExplorer } from "@/components/trade/GenreArtistExplorer";
import { TokenTable } from "./TokenTable";

export function DiscoveryFeed() {
  const searchParams = useSearchParams();
  const query = searchParams.get("q");

  const [tokens, setTokens] = useState<TokenRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTokens = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (query) params.set("q", query);

      const res = await fetch(`/api/tokens?${params.toString()}`);
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error ?? "Failed to load feed");
      }

      setTokens(json.tokens ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load feed");
      setTokens([]);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    loadTokens();
    const interval = setInterval(loadTokens, REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [loadTokens]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-zinc-100">
          {query ? `Search: ${query}` : "Verified Launches"}
        </h1>
        <p className="text-sm text-zinc-500">
          {query
            ? "Search results from Solana DEXes."
            : "Only platform-verified tokens with safeguards enabled."}
        </p>
      </div>

      <GenreArtistExplorer />

      {error && (
        <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      <TokenTable
        tokens={tokens}
        loading={loading}
        onRefresh={loadTokens}
        emptyMessage={
          query
            ? "No tokens found for this search."
            : "No verified artist launches yet. Approved Rap Dev launches appear here after on-chain verification."
        }
      />
    </div>
  );
}

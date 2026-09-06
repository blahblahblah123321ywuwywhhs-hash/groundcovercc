/**
 * Values safe to read in browser bundles (`NEXT_PUBLIC_*` only).
 * Never add API keys, RPC keys, or service secrets here.
 */
export function getPublicAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
}

export function getInsightXEmbedId(): string | undefined {
  return process.env.NEXT_PUBLIC_INSIGHTX_EMBED_ID?.trim() || undefined;
}

/** Browser-safe Solana RPC (Helius free tier URL). Server uses RPC_URL instead. */
export function getPublicRpcUrl(): string | undefined {
  return process.env.NEXT_PUBLIC_RPC_URL?.trim() || undefined;
}

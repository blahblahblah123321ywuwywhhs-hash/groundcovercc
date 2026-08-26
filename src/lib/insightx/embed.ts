import { DEMO_MINT } from "@/lib/demo/demo-coin";
import { getInsightXEmbedId } from "@/lib/env/public";

/** Real Solana mint shown in demo — practice DEMO mint has no InsightX atlas. */
export const DEMO_INSIGHTX_REFERENCE_MINT =
  "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";

export function resolveInsightXMint(mint: string): string {
  if (mint === DEMO_MINT || mint.startsWith("DEMO")) {
    return DEMO_INSIGHTX_REFERENCE_MINT;
  }
  return mint;
}

export function getInsightXAtlasEmbedUrl(
  mint: string,
  options?: { compact?: boolean; refreshKey?: number },
): string {
  const address = resolveInsightXMint(mint);
  const params = new URLSearchParams();

  const embedId = getInsightXEmbedId();
  if (embedId) params.set("embed_id", embedId);

  if (options?.compact) {
    params.set("hide", "token");
    params.set("zoom", "0.55");
    params.set("v", "2");
  }

  if (options?.refreshKey) params.set("_r", String(options.refreshKey));

  const query = params.toString();
  return `https://embed.insightx.network/atlas/sol/${encodeURIComponent(address)}${query ? `?${query}` : ""}`;
}

export function getInsightXAtlasExternalUrl(mint: string): string {
  const address = resolveInsightXMint(mint);
  return `https://app.insightx.network/atlas/sol/${encodeURIComponent(address)}`;
}

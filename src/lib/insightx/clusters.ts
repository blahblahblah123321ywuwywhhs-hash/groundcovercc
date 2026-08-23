import { DEMO_MINT } from "@/lib/demo/demo-coin";
import { getDemoHolders, HOLDER_CATEGORY_COLORS } from "@/lib/demo/holders";
import type { InsightXClustersPayload, InsightXClustersResponse } from "@/lib/insightx/types";

const INSIGHTX_BASE = "https://api.insightx.network";

export function demoInsightXClusters(): InsightXClustersResponse {
  const holders = getDemoHolders();
  const totalSupply = holders.reduce((sum, holder) => sum + holder.balanceTokens, 0);

  const clusters = holders.slice(0, 12).map((holder) => ({
    pct: holder.percentOfSupply,
    tags: [holder.category],
    cluster_addresses: [
      {
        address: holder.address,
        balance: holder.balanceTokens,
        percentage: holder.percentOfSupply,
        tags: [holder.category],
      },
    ],
  }));

  return {
    source: "demo",
    data: {
      total_supply: totalSupply,
      total_cluster_pct: clusters.reduce((sum, cluster) => sum + cluster.pct, 0),
      clusters,
    },
  };
}

export async function fetchInsightXClusters(mint: string): Promise<InsightXClustersResponse> {
  if (mint === DEMO_MINT || mint.startsWith("DEMO")) {
    return demoInsightXClusters();
  }

  const apiKey = process.env.INSIGHTX_API_KEY?.trim();
  if (!apiKey) {
    return demoInsightXClusters();
  }

  const response = await fetch(
    `${INSIGHTX_BASE}/dex-metrics/v1/sol/${encodeURIComponent(mint)}/clusters`,
    {
      headers: {
        Accept: "application/json",
        "x-api-key": apiKey,
      },
      next: { revalidate: 120 },
    },
  );

  if (!response.ok) {
    throw new Error(`InsightX clusters failed (${response.status})`);
  }

  const json = (await response.json()) as { data?: InsightXClustersPayload };
  if (!json.data?.clusters?.length) {
    throw new Error("InsightX returned no cluster data");
  }

  return { source: "insightx", data: json.data };
}

export function clusterColor(tags?: string[]): string {
  const tag = tags?.[0]?.toLowerCase() ?? "";
  if (tag.includes("dev")) return HOLDER_CATEGORY_COLORS.dev;
  if (tag.includes("sniper")) return HOLDER_CATEGORY_COLORS.sniper;
  if (tag.includes("bundler")) return HOLDER_CATEGORY_COLORS.bundler;
  if (tag.includes("lp") || tag.includes("pool")) return HOLDER_CATEGORY_COLORS.lp;
  if (tag.includes("whale")) return HOLDER_CATEGORY_COLORS.whale;
  return "#a78bfa";
}

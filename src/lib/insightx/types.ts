export interface InsightXClusterAddress {
  address: string;
  balance: number;
  percentage: number;
  tags?: string[];
}

export interface InsightXCluster {
  pct: number;
  tags?: string[];
  cluster_addresses: InsightXClusterAddress[];
}

export interface InsightXClustersPayload {
  total_supply: number;
  total_cluster_pct: number;
  clusters: InsightXCluster[];
}

export interface InsightXClustersResponse {
  data: InsightXClustersPayload;
  source: "insightx" | "demo";
}

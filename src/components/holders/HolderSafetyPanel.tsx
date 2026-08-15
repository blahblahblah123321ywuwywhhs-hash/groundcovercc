"use client";

import { useCallback, useEffect, useState } from "react";
import { HolderClusterWarning } from "@/components/holders/HolderClusterWarning";
import type { HolderClusterReport } from "@/lib/holders/cluster-analysis";

interface HolderSafetyPanelProps {
  mint: string;
  refreshKey?: number;
}

export function HolderSafetyPanel({ mint, refreshKey = 0 }: HolderSafetyPanelProps) {
  const [report, setReport] = useState<HolderClusterReport | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/token/${encodeURIComponent(mint)}/holders`);
      if (!response.ok) {
        setReport(null);
        return;
      }
      const json = (await response.json()) as { clusterReport?: HolderClusterReport | null };
      setReport(json.clusterReport ?? null);
    } catch {
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [mint]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  if (loading || !report || report.severity === "none") return null;

  return <HolderClusterWarning report={report} />;
}

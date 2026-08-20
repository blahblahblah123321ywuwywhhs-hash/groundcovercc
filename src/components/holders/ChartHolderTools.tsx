"use client";

import { useCallback, useEffect, useState } from "react";
import { ExternalLink, Users, Waypoints, X } from "lucide-react";
import {
  HOLDER_CATEGORY_COLORS,
  HOLDER_CATEGORY_LABELS,
  type DemoHolder,
} from "@/lib/demo/holders";
import type { HolderClusterReport } from "@/lib/holders/cluster-analysis";
import {
  getBubblemapsEmbedUrl,
  getBubblemapsPartnerUrl,
} from "@/lib/holders/live-holders";
import { formatCompactNumber, shortenAddress } from "@/lib/format";
import { cn } from "@/lib/utils";

type HolderToolTab = "holders" | "clusters" | "bubblemaps";

interface HolderRow {
  address: string;
  label: string;
  percent: number;
  balance: number;
  category: DemoHolder["category"];
}

interface ChartHolderToolsProps {
  mint: string;
  symbol: string;
}

export function ChartHolderTools({ mint, symbol }: ChartHolderToolsProps) {
  const [activeTab, setActiveTab] = useState<HolderToolTab | null>(null);
  const [holders, setHolders] = useState<HolderRow[]>([]);
  const [clusterReport, setClusterReport] = useState<HolderClusterReport | null>(null);
  const [loading, setLoading] = useState(false);

  const embedUrl = getBubblemapsPartnerUrl(mint);
  const externalUrl = getBubblemapsEmbedUrl(mint);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/token/${encodeURIComponent(mint)}/holders`);
      const json = (await response.json()) as {
        holders?: HolderRow[];
        clusterReport?: HolderClusterReport | null;
      };
      if (response.ok) {
        setHolders(json.holders ?? []);
        setClusterReport(json.clusterReport ?? null);
      }
    } catch {
      setHolders([]);
      setClusterReport(null);
    } finally {
      setLoading(false);
    }
  }, [mint]);

  useEffect(() => {
    if (activeTab) load();
  }, [activeTab, load]);

  const tabs: { id: HolderToolTab; label: string; icon: typeof Users }[] = [
    { id: "holders", label: "Top holders", icon: Users },
    { id: "clusters", label: "Clusters", icon: Waypoints },
    { id: "bubblemaps", label: "Bubblemaps", icon: ExternalLink },
  ];

  return (
    <div className="border-b border-purple-900/20 bg-zinc-900/20">
      <div className="flex flex-wrap items-center gap-2 px-3 py-2">
        <span className="text-[10px] font-medium uppercase tracking-wide text-zinc-600">
          Chart tools
        </span>
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab((current) => (current === id ? null : id))}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] transition",
              activeTab === id
                ? "border-violet-500/40 bg-violet-500/15 text-violet-200"
                : "border-purple-900/30 text-zinc-500 hover:text-zinc-300",
            )}
          >
            <Icon className="h-3 w-3" />
            {label}
          </button>
        ))}
      </div>

      {activeTab && (
        <div className="relative border-t border-purple-900/20 bg-[#06060a]">
          <button
            type="button"
            onClick={() => setActiveTab(null)}
            className="absolute right-2 top-2 rounded-md p-1 text-zinc-500 hover:text-zinc-300"
            aria-label="Close holder tools"
          >
            <X className="h-4 w-4" />
          </button>

          {loading ? (
            <p className="px-4 py-8 text-center text-sm text-zinc-500">Loading holder data…</p>
          ) : activeTab === "holders" ? (
            <div className="max-h-[280px] overflow-y-auto p-3 pt-8">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-[10px] uppercase tracking-wide text-zinc-600">
                    <th className="pb-2 pr-2">#</th>
                    <th className="pb-2 pr-2">Wallet</th>
                    <th className="pb-2 pr-2">Type</th>
                    <th className="pb-2 pr-2 text-right">Balance</th>
                    <th className="pb-2 text-right">%</th>
                  </tr>
                </thead>
                <tbody>
                  {holders.slice(0, 20).map((holder, index) => (
                    <tr key={holder.address} className="border-t border-purple-900/15 text-zinc-300">
                      <td className="py-2 pr-2 text-zinc-600">{index + 1}</td>
                      <td className="py-2 pr-2">
                        <p className="font-medium text-zinc-200">{holder.label}</p>
                        <p className="font-mono text-[10px] text-zinc-600">
                          {shortenAddress(holder.address, 4)}
                        </p>
                      </td>
                      <td className="py-2 pr-2">
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px]"
                          style={{
                            color: HOLDER_CATEGORY_COLORS[holder.category],
                            backgroundColor: `${HOLDER_CATEGORY_COLORS[holder.category]}22`,
                          }}
                        >
                          {HOLDER_CATEGORY_LABELS[holder.category]}
                        </span>
                      </td>
                      <td className="py-2 pr-2 text-right font-mono">
                        {formatCompactNumber(holder.balance)}
                      </td>
                      <td className="py-2 text-right font-mono text-violet-300">
                        {holder.percent.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {holders.length === 0 && (
                <p className="py-6 text-center text-sm text-zinc-500">No holder data yet.</p>
              )}
            </div>
          ) : activeTab === "clusters" ? (
            <div className="space-y-3 p-4 pt-8 text-sm">
              {!clusterReport || clusterReport.severity === "none" ? (
                <p className="text-zinc-500">No suspicious wallet clusters detected.</p>
              ) : (
                <>
                  <p
                    className={cn(
                      "font-medium",
                      clusterReport.severity === "warning" ? "text-rose-400" : "text-amber-300",
                    )}
                  >
                    {clusterReport.headline}
                  </p>
                  <p className="text-xs text-zinc-500">{clusterReport.detail}</p>
                  <ul className="space-y-2 text-xs text-zinc-400">
                    {clusterReport.clusters.slice(0, 5).map((cluster) => (
                      <li
                        key={cluster.funderWallet}
                        className="rounded-lg border border-purple-900/20 bg-zinc-900/40 px-3 py-2"
                      >
                        Funder {cluster.funderShort} · {cluster.walletCount} wallets ·{" "}
                        {cluster.combinedPercent.toFixed(1)}% supply
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          ) : (
            <div className="p-3 pt-8">
              <iframe
                title={`Bubblemaps for ${symbol}`}
                src={embedUrl}
                className="h-[260px] w-full rounded-lg border border-purple-900/20 bg-[#06060a]"
                loading="lazy"
                referrerPolicy="no-referrer"
              />
              <a
                href={externalUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-xs text-violet-300 hover:text-violet-200"
              >
                Open full Bubblemaps
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

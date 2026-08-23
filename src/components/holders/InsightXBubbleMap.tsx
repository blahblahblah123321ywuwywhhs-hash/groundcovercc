"use client";

import { useMemo } from "react";
import { ExternalLink } from "lucide-react";
import { DEMO_MINT } from "@/lib/demo/demo-coin";
import {
  getInsightXAtlasEmbedUrl,
  getInsightXAtlasExternalUrl,
} from "@/lib/insightx/embed";
import { cn } from "@/lib/utils";

interface InsightXBubbleMapProps {
  mint: string;
  refreshKey?: number;
  compact?: boolean;
  corner?: boolean;
  fill?: boolean;
}

export function InsightXBubbleMap({
  mint,
  refreshKey = 0,
  compact = false,
  corner = false,
  fill = false,
}: InsightXBubbleMapProps) {
  const isDemo = mint === DEMO_MINT || mint.startsWith("DEMO");
  const embedUrl = useMemo(
    () => getInsightXAtlasEmbedUrl(mint, { compact: compact || fill || corner, refreshKey }),
    [mint, compact, corner, fill, refreshKey],
  );
  const externalUrl = useMemo(() => getInsightXAtlasExternalUrl(mint), [mint]);

  return (
    <div className={cn("flex h-full min-h-0 flex-col", compact ? "gap-0.5" : "gap-2")}>
      <div
        className={cn(
          "relative min-h-0 flex-1 overflow-hidden rounded-lg border border-purple-900/20 bg-[#06060a]",
          fill || corner ? "h-full" : compact ? "min-h-[160px]" : "min-h-[320px]",
        )}
      >
        <iframe
          key={embedUrl}
          title="InsightX Atlas holder map"
          src={embedUrl}
          allow="clipboard-write"
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-full w-full border-0 bg-[#06060a]"
        />
      </div>

      {(compact || fill || corner) && (
        <div className="flex shrink-0 items-center justify-between gap-2 px-0.5">
          <p className="truncate text-[9px] text-zinc-600">
            {isDemo ? "Demo preview · reference token map" : "InsightX Atlas Live"}
          </p>
          <a
            href={externalUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-0.5 text-[9px] text-violet-400 hover:text-violet-300"
          >
            Open
            <ExternalLink className="h-2.5 w-2.5" />
          </a>
        </div>
      )}
    </div>
  );
}

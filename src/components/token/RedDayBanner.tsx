import Link from "next/link";
import { CloudSun } from "lucide-react";
import { FanStackExitHint } from "@/components/experience/FanStackExitHint";
import { fanChangeDetail, isRedDay } from "@/lib/experience/fan-copy";

interface RedDayBannerProps {
  priceChange24h: number;
  artistName?: string | null;
  symbol?: string;
  poolAddress?: string;
}

export function RedDayBanner({ priceChange24h, artistName, symbol, poolAddress }: RedDayBannerProps) {
  if (!isRedDay(priceChange24h)) return null;

  const artist = artistName ?? "the artist";

  return (
    <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-4">
      <div className="flex items-start gap-3">
        <div className="rounded-lg bg-sky-500/10 p-2 text-sky-300">
          <CloudSun className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-sky-100">Cooling off today — that&apos;s normal</h3>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            {fanChangeDetail(priceChange24h)} Check{" "}
            <Link href="/announcements" className="text-violet-300 hover:underline">
              artist updates
            </Link>{" "}
            for {artist} — you don&apos;t have to stare at the chart.
          </p>
          <Link
            href="/settings#dictionary"
            className="mt-3 inline-flex text-xs text-sky-300/90 hover:text-sky-200 hover:underline"
          >
            What&apos;s a cooling off day? →
          </Link>
          {symbol && poolAddress && (
            <div className="mt-3">
              <FanStackExitHint symbol={symbol} poolAddress={poolAddress} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

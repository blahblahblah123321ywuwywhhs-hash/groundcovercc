"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { TokenChartPanel } from "@/components/charts/TokenChartPanel";
import { LiveBubbleMap } from "@/components/holders/LiveBubbleMap";
import { HolderSafetyPanel } from "@/components/holders/HolderSafetyPanel";
import { NativeTradePanel } from "@/components/trade/NativeTradePanel";
import { TradeTerminalLayout } from "@/components/trade/TradeTerminalLayout";
import { GraduationProgressPanel } from "@/components/token/GraduationProgressPanel";
import { LifecycleBanner } from "@/components/token/LifecycleBanner";
import { LaunchLifecyclePanel } from "@/components/token/LaunchLifecyclePanel";
import { StackExchangePanel } from "@/components/token/StackExchangePanel";
import { TreasuryBuybackPanel } from "@/components/token/TreasuryBuybackPanel";
import { SupplySplitPanel } from "@/components/token/SupplySplitPanel";
import { TokenAboutPanel } from "@/components/token/TokenAboutPanel";
import { TokenArtistPanel } from "@/components/artist/TokenArtistPanel";
import { WatchlistButton } from "@/components/watchlist/WatchlistButton";
import { buildAboutStatsFromToken } from "@/lib/token/about-stats";
import { TokenMetricsPanel } from "@/components/token/TokenMetricsPanel";
import { RedDayBanner } from "@/components/token/RedDayBanner";
import { TokenTrustPanel } from "@/components/token/TokenTrustPanel";
import { LiquidityHealthPanel } from "@/components/token/LiquidityHealthPanel";
import { HoardMetricsStrip } from "@/components/token/HoardMetricsStrip";
import { HoardStackLeaderboard } from "@/components/token/HoardStackLeaderboard";
import { FanChartSafetyFrame } from "@/components/experience/FanChartSafetyFrame";
import { MarketModeBanner } from "@/components/experience/MarketModeBanner";
import { MarketModeToggle } from "@/components/experience/MarketModeToggle";
import { useExperience } from "@/lib/experience/useExperience";
import { useMarketMode } from "@/lib/experience/useMarketMode";
import { fanChangeLabel } from "@/lib/experience/fan-copy";
import { formatPercent, formatUsd, shortenAddress } from "@/lib/format";
import type { OhlcvCandle, TokenDetail } from "@/lib/types";
import {
  isBuyEnabled,
  isChartFrozen,
  isSwapEnabled,
  resolveLifecycleStatus,
} from "@/lib/launch/lifecycle";
import type { GraduationProgressSnapshot } from "@/lib/launch/graduation";
import type { RegisteredLaunch } from "@/lib/launch/types";
import type { SupplySplitBreakdown } from "@/lib/launch/supply-split";
import type { TokenAnalytics } from "@/lib/token/analytics";
import type { PublicArtistProfile } from "@/lib/follows/types";
import { percentColor } from "@/lib/utils";

interface TokenDetailViewProps {
  token: TokenDetail;
  chart: OhlcvCandle[];
  analytics: TokenAnalytics;
  artist?: PublicArtistProfile | null;
  launch?: RegisteredLaunch | null;
  graduationProgress?: GraduationProgressSnapshot | null;
  supplySplit?: SupplySplitBreakdown | null;
  successorSymbol?: string | null;
  chartFrozen?: boolean;
  frozenChartLabel?: string;
}

export function TokenDetailView({
  token,
  chart,
  analytics,
  artist,
  launch,
  graduationProgress,
  supplySplit,
  successorSymbol,
  chartFrozen = false,
  frozenChartLabel,
}: TokenDetailViewProps) {
  const searchParams = useSearchParams();
  const { isFanSimple, isDesktopWeb } = useExperience();
  const initialSide = searchParams.get("side") === "sell" ? "sell" : "buy";
  const initialTab = searchParams.get("tab") === "send" ? "send" : "swap";
  const initialLane = searchParams.get("lane");
  const { mode: marketMode, setMode: setMarketMode, chartUnlocked, refreshUnlock } =
    useMarketMode(initialLane, {
      preferChart: isDesktopWeb,
      chartUnlockedByDefault: isDesktopWeb,
    });
  const artistName = artist?.name ?? artist?.username;
  const lifecycleStatus = launch ? resolveLifecycleStatus(launch) : null;
  const swapEnabled = isSwapEnabled(launch);
  const buyEnabled = isBuyEnabled(launch);
  const swapDisabled = launch ? !swapEnabled : false;
  const buyDisabled = launch ? !buyEnabled : false;
  const disabledMessage =
    lifecycleStatus === "genesis_antique"
      ? "Genesis antique — use the collector market below, not live Jupiter swaps."
      : lifecycleStatus === "archived"
        ? "This coin was retired. Live trading is disabled on GroundCover."
        : lifecycleStatus === "sunset_closing"
          ? "Genesis closing window — sells only until the chart freezes."
          : undefined;
  const showStackExchange = Boolean(launch);
  const showBuyback = launch && Boolean(launch.buybackTreasuryUnlockedAt);
  const hoardMarketLayout = marketMode === "hoard";

  const tradePanel = (
    <NativeTradePanel
      token={token}
      launch={launch}
      trust={analytics.trust}
      initialSide={initialSide}
      initialTab={initialTab}
      swapDisabled={swapDisabled}
      buyDisabled={buyDisabled}
      disabledMessage={disabledMessage}
      terminalEmbedded={isDesktopWeb && marketMode === "chart"}
      marketMode={marketMode}
    />
  );

  const chartPanel = (
    <FanChartSafetyFrame mode={marketMode} symbol={token.symbol}>
      <TokenChartPanel
        poolAddress={token.poolAddress}
        initialData={chart}
        frozen={chartFrozen}
        frozenLabel={frozenChartLabel}
        mint={token.address}
        symbol={token.symbol}
        terminal={isDesktopWeb}
      />
    </FanChartSafetyFrame>
  );

  return (
    <div className="space-y-6">
      <Link
        href="/market"
        className="inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-zinc-200"
      >
        <ArrowLeft className="h-4 w-4" />
        {isFanSimple ? "Back to discover" : "Back to feed"}
      </Link>

      <div className="rounded-xl border border-zinc-800/40 bg-[#181818] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <div className="relative h-14 w-14 overflow-hidden rounded-full bg-zinc-800">
              {token.imageUrl ? (
                <Image
                  src={token.imageUrl}
                  alt={token.symbol}
                  fill
                  className="object-cover"
                  unoptimized
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-lg font-semibold text-zinc-400">
                  {token.symbol.slice(0, 2)}
                </div>
              )}
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-zinc-100">
                {token.name}{" "}
                <span className="text-zinc-500">({token.symbol})</span>
              </h1>
              {isDesktopWeb && (
                <p className="font-mono text-sm text-zinc-500">
                  {shortenAddress(token.address, 6)} · Pool {shortenAddress(token.poolAddress, 6)}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div className={`grid gap-3 ${isFanSimple ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-2 sm:grid-cols-4"}`}>
              <Stat label="Price now" value={formatUsd(token.priceUsd)} />
              {isFanSimple ? (
                <Stat
                  label="Today"
                  value={fanChangeLabel(token.priceChange24h)}
                  valueClass="text-zinc-300"
                />
              ) : (
                <Stat
                  label="24h Change"
                  value={formatPercent(token.priceChange24h)}
                  valueClass={percentColor(token.priceChange24h)}
                />
              )}
              {isDesktopWeb && (
                <>
                  <Stat label="Market Cap" value={formatUsd(token.marketCapUsd, true)} />
                  <Stat label="Liquidity" value={formatUsd(token.liquidityUsd, true)} />
                </>
              )}
            </div>
            <WatchlistButton
              mint={token.address}
              symbol={token.symbol}
              name={token.name}
              poolAddress={token.poolAddress}
              imageUrl={token.imageUrl}
            />
          </div>
        </div>

        {token.website && (
          <div className="mt-4">
            <a
              href={token.website}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:underline"
            >
              Website <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

        {artist && <TokenArtistPanel artist={artist} />}
      </div>

      <>
        <MarketModeBanner mode={marketMode} fanAudience={isFanSimple} />
        <div className="rounded-xl border border-zinc-800/40 bg-[#181818] p-4">
          <MarketModeToggle
            mode={marketMode}
            chartUnlocked={chartUnlocked}
            onModeChange={setMarketMode}
            onUnlock={refreshUnlock}
            showPracticeHint={isFanSimple}
          />
        </div>
      </>

      {isFanSimple && (
        <RedDayBanner
          priceChange24h={token.priceChange24h}
          artistName={artistName}
          symbol={token.symbol}
          poolAddress={token.poolAddress}
        />
      )}

      <TokenTrustPanel trust={analytics.trust} compact={isFanSimple} />

      <LiquidityHealthPanel
        liquidityUsd={token.liquidityUsd}
        marketCapUsd={token.marketCapUsd}
        compact={!isFanSimple}
      />

      <HoardMetricsStrip
        analytics={analytics}
        liquidityUsd={token.liquidityUsd}
        marketCapUsd={token.marketCapUsd}
        visible={marketMode === "hoard"}
      />

      {launch && <LifecycleBanner launch={launch} successorSymbol={successorSymbol} />}

      {launch && !isFanSimple && <LaunchLifecyclePanel launch={launch} />}

      {graduationProgress && (
        <GraduationProgressPanel progress={graduationProgress} symbol={token.symbol} />
      )}

      {launch && supplySplit && !isFanSimple && (
        <SupplySplitPanel breakdown={supplySplit} launch={launch} />
      )}

      {showBuyback && launch && (
        <TreasuryBuybackPanel
          mint={launch.mint}
          symbol={token.symbol}
          unlocked={Boolean(launch.buybackTreasuryUnlockedAt)}
        />
      )}

      {showStackExchange && launch && !hoardMarketLayout && (
        <StackExchangePanel mint={launch.mint} symbol={token.symbol} />
      )}

      <HolderSafetyPanel mint={token.address} />

      {isDesktopWeb && (
        <>
          <TokenAboutPanel
            name={token.name}
            symbol={token.symbol}
            stats={buildAboutStatsFromToken(token, chart)}
          />
          <TokenMetricsPanel analytics={analytics} />
        </>
      )}

      <div className={isDesktopWeb ? undefined : "space-y-6"}>
        {hoardMarketLayout ? (
          <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)] lg:items-start lg:gap-4 lg:space-y-0">
            <div className="space-y-4">
              {chartPanel}
              {showStackExchange && launch && (
                <StackExchangePanel mint={launch.mint} symbol={token.symbol} compact />
              )}
              <HoardStackLeaderboard mint={token.address} symbol={token.symbol} />
            </div>
            <div className="rounded-xl border border-zinc-800/40 bg-[#181818] p-3 lg:sticky lg:top-4">
              {tradePanel}
            </div>
          </div>
        ) : isDesktopWeb ? (
          <TradeTerminalLayout
            mint={token.address}
            symbol={token.symbol}
            bubbleMap={<LiveBubbleMap mint={token.address} compact defaultView="bubblemaps" />}
            chart={chartPanel}
            tradePanel={tradePanel}
          />
        ) : (
          <>
            {(!isFanSimple || marketMode === "chart") && (
              <div className="rounded-xl border border-zinc-800/40 bg-[#181818] p-3">
                <LiveBubbleMap mint={token.address} compact defaultView="bubblemaps" />
              </div>
            )}
            {chartPanel}
            <div className="rounded-xl border border-zinc-800/40 bg-[#181818] p-3">
              {tradePanel}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  valueClass = "text-zinc-100",
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="rounded-lg border border-zinc-800/40 bg-zinc-900/30 px-3 py-2">
      <p className="text-[10px] uppercase tracking-wide text-zinc-500">{label}</p>
      <p className={`font-mono text-sm ${valueClass}`}>{value}</p>
    </div>
  );
}

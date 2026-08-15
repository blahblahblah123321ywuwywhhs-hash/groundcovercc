import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TokenDetailView } from "@/components/token/TokenDetailView";
import { fetchOhlcv, fetchTokenDetail } from "@/lib/gecko";
import { buildGraduationProgressSnapshot } from "@/lib/launch/graduation";
import { getLaunchByMint } from "@/lib/launch/registry";
import { buildSupplySplitBreakdown } from "@/lib/launch/supply-split";
import { getPublicArtistById } from "@/lib/profile/public";
import { absoluteUrl, createPageMetadata } from "@/lib/seo/site";
import { buildTokenAnalytics } from "@/lib/token/analytics";
import { sanitizeMintParam } from "@/lib/security/validation";

interface TokenPageProps {
  params: Promise<{ pool: string }>;
}

export async function generateMetadata({ params }: TokenPageProps): Promise<Metadata> {
  const { pool: rawPool } = await params;
  const pool = sanitizeMintParam(rawPool);
  if (!pool) {
    return createPageMetadata({
      title: "Token Not Found",
      description: "This token page could not be found on GroundCover.",
      path: "/",
      index: false,
    });
  }

  const token = await fetchTokenDetail(pool);
  if (!token) {
    return createPageMetadata({
      title: "Token Not Found",
      description: "This token page could not be found on GroundCover.",
      path: `/token/${pool}`,
      index: false,
    });
  }

  return {
    ...createPageMetadata({
      title: `${token.symbol} · ${token.name}`,
      description: `Trade ${token.name} (${token.symbol}) on GroundCover with safety checks, charts, and Jupiter swaps.`,
      path: `/token/${token.poolAddress}`,
    }),
    openGraph: {
      title: `${token.symbol} · ${token.name} · GroundCover`,
      description: `Trade ${token.name} (${token.symbol}) on GroundCover with safety checks, charts, and Jupiter swaps.`,
      url: absoluteUrl(`/token/${token.poolAddress}`),
      siteName: "GroundCover",
      type: "website",
      locale: "en_US",
      images: token.imageUrl ? [{ url: token.imageUrl, alt: `${token.symbol} token` }] : undefined,
    },
  };
}

export default async function TokenPage({ params }: TokenPageProps) {
  const { pool: rawPool } = await params;
  const pool = sanitizeMintParam(rawPool);

  if (!pool) notFound();

  const token = await fetchTokenDetail(pool);

  if (!token) notFound();

  const [chart, analytics, launch] = await Promise.all([
    fetchOhlcv(pool),
    buildTokenAnalytics(token),
    getLaunchByMint(token.address),
  ]);

  const artist = launch ? await getPublicArtistById(launch.ownerUserId) : null;

  const graduationProgress = launch
    ? buildGraduationProgressSnapshot({
        launch,
        token,
        holderCount: analytics.simplified.holders,
        spotifyMonthlyListeners: artist?.spotifyMonthlyListeners,
        streakDays: launch.graduationStreakDays ?? 0,
      })
    : null;

  const supplySplit = launch ? buildSupplySplitBreakdown(launch) : null;

  return (
    <TokenDetailView
      token={token}
      chart={chart}
      analytics={analytics}
      artist={artist}
      launch={launch}
      graduationProgress={graduationProgress}
      supplySplit={supplySplit}
    />
  );
}

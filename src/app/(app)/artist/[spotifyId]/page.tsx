import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArtistDetailView } from "@/components/artist/ArtistDetailView";
import { fetchArtistDetail } from "@/lib/spotify/artist-detail";
import { parseSpotifyArtistId } from "@/lib/spotify/client";
import { absoluteUrl, createPageMetadata } from "@/lib/seo/site";

interface ArtistPageProps {
  params: Promise<{ spotifyId: string }>;
}

export async function generateMetadata({ params }: ArtistPageProps): Promise<Metadata> {
  const { spotifyId: rawId } = await params;
  const spotifyId = parseSpotifyArtistId(rawId);

  if (!spotifyId) {
    return createPageMetadata({
      title: "Artist Not Found",
      description: "This artist page could not be found on GroundCover.",
      path: "/market",
      index: false,
    });
  }

  const artist = await fetchArtistDetail(spotifyId);
  if (!artist) {
    return createPageMetadata({
      title: "Artist Not Found",
      description: "This artist page could not be found on GroundCover.",
      path: `/artist/${spotifyId}`,
      index: false,
    });
  }

  return {
    ...createPageMetadata({
      title: `${artist.name} · Artist`,
      description: artist.synopsis.summary.slice(0, 160),
      path: `/artist/${artist.spotifyId}`,
    }),
    openGraph: {
      title: `${artist.name} · GroundCover`,
      description: artist.synopsis.headline,
      url: absoluteUrl(`/artist/${artist.spotifyId}`),
      siteName: "GroundCover",
      type: "profile",
      locale: "en_US",
      images: artist.imageUrl ? [{ url: artist.imageUrl, alt: artist.name }] : undefined,
    },
  };
}

export default async function ArtistPage({ params }: ArtistPageProps) {
  const { spotifyId: rawId } = await params;
  const spotifyId = parseSpotifyArtistId(rawId);

  if (!spotifyId) notFound();

  const artist = await fetchArtistDetail(spotifyId);
  if (!artist) notFound();

  return <ArtistDetailView artist={artist} />;
}

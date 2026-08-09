import type { Metadata } from "next";
import { PublicProfileView } from "@/components/profile/PublicProfileView";
import { createPageMetadata } from "@/lib/seo/site";

interface ProfilePageProps {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({ params }: ProfilePageProps): Promise<Metadata> {
  const { username } = await params;
  return createPageMetadata({
    title: `@${username}`,
    description: `View ${username}'s GroundCover artist profile, followers, and announcements.`,
    path: `/profile/${username}`,
  });
}

export default async function PublicProfilePage({ params }: ProfilePageProps) {
  const { username } = await params;
  return <PublicProfileView username={username} />;
}

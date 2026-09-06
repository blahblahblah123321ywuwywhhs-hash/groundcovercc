import type { UserBadge } from "@/lib/badges/types";

export interface ArtistFollow {
  followerUserId: string;
  artistUserId: string;
  createdAt: number;
}

export interface FollowAccountSummary {
  id: string;
  username: string | null;
  name: string | null;
  image: string | null;
  isRapDev: boolean;
  followedAt: number;
}

export interface FollowerNotification {
  id: string;
  followerUserId: string;
  followerUsername: string | null;
  followerName: string | null;
  followerImage: string | null;
  createdAt: number;
}

export interface PublicArtistProfile {
  id: string;
  username: string | null;
  name: string | null;
  image: string | null;
  bio: string | null;
  banner: string | null;
  twitter: string | null;
  instagram: string | null;
  soundcloud: string | null;
  spotify: string | null;
  spotifyArtistName: string | null;
  spotifyMonthlyListeners: number | null;
  followerCount: number;
  followingCount?: number;
  isRapDev: boolean;
  upcomingPremieres: number;
  badges: UserBadge[];
}

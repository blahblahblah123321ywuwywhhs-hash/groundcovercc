import type { UserBadge } from "@/lib/badges/types";

export type RapDevStatus = "none" | "pending" | "approved" | "rejected";

export type CreatorRole = "rapper" | "producer";

export type AuthProvider = "google" | "apple" | "facebook" | "email";

export interface PlatformUser {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  username: string | null;
  bio: string | null;
  banner: string | null;
  twitter: string | null;
  instagram: string | null;
  soundcloud: string | null;
  spotify: string | null;
  walletAddress: string | null;
  passwordHash?: string | null;
  emailVerified?: boolean;
  authProvider?: AuthProvider;
  creatorRole?: CreatorRole | null;
  producerPortfolioUrl?: string | null;
  rapDevStatus: RapDevStatus;
  rapDevRequestedAt?: number;
  rapDevReviewedAt?: number;
  rapDevReviewedBy?: string;
  spotifyArtistId?: string;
  spotifyArtistUrl?: string;
  spotifyArtistName?: string;
  spotifyMonthlyListeners?: number | null;
  spotifyFollowers?: number | null;
  spotifyFetchedAt?: number;
  badges?: UserBadge[];
  createdAt: number;
  updatedAt: number;
}

export interface SpotifyArtistSnapshot {
  artistId: string;
  artistUrl: string;
  name: string;
  imageUrl: string | null;
  followers: number | null;
  monthlyListeners: number | null;
  fetchedAt: number;
}

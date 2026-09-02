import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { fetchSpotifyArtistSnapshot } from "@/lib/spotify/client";
import { canAccessRapDev, isAdminEmail } from "@/lib/users/admin";
import { getSessionEmail, resolveAccountEmail } from "@/lib/users/session-email";
import {
  getUserById,
  updateUser,
  upsertOAuthUser,
} from "@/lib/users/registry";
import {
  jsonError,
  rateLimit,
  readJsonBody,
  requireAuth,
} from "@/lib/security/api-guard";

const rapperRequestSchema = z.object({
  creatorRole: z.literal("rapper").optional(),
  spotifyUrl: z.string().min(8).max(512),
});

const producerRequestSchema = z.object({
  creatorRole: z.literal("producer"),
  portfolioUrl: z.string().trim().min(8).max(512),
  displayName: z.string().trim().max(80).optional(),
});

export async function GET() {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const session = await auth();
  let user = await getUserById(authResult.session.userId);
  const email = resolveAccountEmail(session, user);

  if (!user && email) {
    user = await upsertOAuthUser({
      id: authResult.session.userId,
      email,
      name: session?.user?.name,
      image: session?.user?.image,
    });
  }

  const approved = canAccessRapDev(email ?? user?.email, user?.rapDevStatus);
  const isAdmin = isAdminEmail(email ?? user?.email);

  if (!user) {
    return NextResponse.json({
      status: "none" as const,
      approved,
      isAdmin,
    });
  }

  return NextResponse.json({
    status: user.rapDevStatus,
    approved,
    isAdmin,
    creatorRole: user.creatorRole ?? null,
    producerPortfolioUrl: user.producerPortfolioUrl ?? null,
    spotifyArtistName: user.spotifyArtistName ?? null,
    spotifyArtistUrl: user.spotifyArtistUrl ?? null,
    spotifyMonthlyListeners: user.spotifyMonthlyListeners ?? null,
    spotifyFollowers: user.spotifyFollowers ?? null,
    requestedAt: user.rapDevRequestedAt ?? null,
    reviewedAt: user.rapDevReviewedAt ?? null,
  });
}

export async function POST(request: NextRequest) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 10);
  if (limited) return limited;

  const bodyResult = await readJsonBody<unknown>(request);
  if (!bodyResult.ok) return bodyResult.response;

  const session = await auth();
  if (!session?.user?.email) {
    return jsonError("Missing account email.", 400);
  }

  await upsertOAuthUser({
    id: authResult.session.userId,
    email: session.user.email,
    name: session.user.name,
    image: session.user.image,
  });

  const parsedProducer = producerRequestSchema.safeParse(bodyResult.data);
  if (parsedProducer.success) {
    const portfolioUrl = parsedProducer.data.portfolioUrl;
    if (!/^https?:\/\//i.test(portfolioUrl)) {
      return jsonError("Portfolio link must start with http:// or https://");
    }

    const updated = await updateUser(authResult.session.userId, {
      creatorRole: "producer",
      producerPortfolioUrl: portfolioUrl,
      name: parsedProducer.data.displayName?.trim() || undefined,
      rapDevStatus: "pending",
      rapDevRequestedAt: Date.now(),
      rapDevReviewedAt: undefined,
      rapDevReviewedBy: undefined,
    });

    return NextResponse.json({
      status: updated?.rapDevStatus ?? "pending",
      approved: false,
      creatorRole: "producer",
      producerPortfolioUrl: updated?.producerPortfolioUrl ?? portfolioUrl,
    });
  }

  const parsedRapper = rapperRequestSchema.safeParse(bodyResult.data);
  if (!parsedRapper.success) {
    return jsonError("Invalid verification payload.");
  }

  try {
    const artist = await fetchSpotifyArtistSnapshot(parsedRapper.data.spotifyUrl);

    const updated = await updateUser(authResult.session.userId, {
      creatorRole: "rapper",
      rapDevStatus: "pending",
      rapDevRequestedAt: Date.now(),
      rapDevReviewedAt: undefined,
      rapDevReviewedBy: undefined,
      spotifyArtistId: artist.artistId,
      spotifyArtistUrl: artist.artistUrl,
      spotifyArtistName: artist.name,
      spotifyMonthlyListeners: artist.monthlyListeners,
      spotifyFollowers: artist.followers,
      spotifyFetchedAt: artist.fetchedAt,
    });

    return NextResponse.json({
      status: updated?.rapDevStatus ?? "pending",
      approved: false,
      creatorRole: "rapper",
      spotifyArtistName: updated?.spotifyArtistName ?? artist.name,
      spotifyArtistUrl: updated?.spotifyArtistUrl ?? artist.artistUrl,
      spotifyMonthlyListeners: updated?.spotifyMonthlyListeners ?? artist.monthlyListeners,
      spotifyFollowers: updated?.spotifyFollowers ?? artist.followers,
      artist,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Spotify lookup failed.";
    return jsonError(message, 400);
  }
}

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

const requestSchema = z.object({
  spotifyUrl: z.string().min(8).max(512),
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

  const parsed = requestSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError("Invalid Spotify artist URL.");
  }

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

  try {
    const artist = await fetchSpotifyArtistSnapshot(parsed.data.spotifyUrl);

    const updated = await updateUser(authResult.session.userId, {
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

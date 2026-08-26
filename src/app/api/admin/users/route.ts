import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { fetchSpotifyArtistSnapshot } from "@/lib/spotify/client";
import { setRapDevStatus, updateUser, getAllUsers } from "@/lib/users/registry";
import type { RapDevStatus } from "@/lib/users/types";
import {
  jsonError,
  rateLimit,
  readJsonBody,
  requireAdmin,
} from "@/lib/security/api-guard";

export async function GET(request: NextRequest) {
  const adminResult = await requireAdmin();
  if (!adminResult.ok) return adminResult.response;

  const limited = rateLimit(request, adminResult.session.userId, 60);
  if (limited) return limited;

  const users = await getAllUsers();
  const status = request.nextUrl.searchParams.get("status");

  const filtered =
    status === "pending"
      ? users.filter((user) => user.rapDevStatus === "pending")
      : users;

  const safeUsers = filtered
    .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
    .map(({ passwordHash: _passwordHash, ...user }) => user);

  return NextResponse.json({ users: safeUsers });
}

const patchSchema = z.object({
  userId: z.string().min(1),
  rapDevStatus: z.enum(["approved", "rejected", "pending", "none"]),
  refreshSpotify: z.boolean().optional(),
});

export async function PATCH(request: NextRequest) {
  const adminResult = await requireAdmin();
  if (!adminResult.ok) return adminResult.response;

  const limited = rateLimit(request, adminResult.session.userId, 30);
  if (limited) return limited;

  const bodyResult = await readJsonBody<unknown>(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = patchSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError("Invalid admin update payload.");
  }

  let user = await setRapDevStatus(
    parsed.data.userId,
    parsed.data.rapDevStatus as RapDevStatus,
    adminResult.email,
  );

  if (!user) {
    return jsonError("User not found.", 404);
  }

  if (parsed.data.refreshSpotify && user.spotifyArtistUrl) {
    try {
      const artist = await fetchSpotifyArtistSnapshot(user.spotifyArtistUrl);
      user =
        (await updateUser(user.id, {
          spotifyArtistId: artist.artistId,
          spotifyArtistUrl: artist.artistUrl,
          spotifyArtistName: artist.name,
          spotifyMonthlyListeners: artist.monthlyListeners,
          spotifyFollowers: artist.followers,
          spotifyFetchedAt: artist.fetchedAt,
        })) ?? user;
    } catch {
      // Keep approval even if Spotify refresh fails.
    }
  }

  return NextResponse.json({ user });
}

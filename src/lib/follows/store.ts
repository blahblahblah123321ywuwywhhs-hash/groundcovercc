import { promises as fs } from "fs";
import path from "path";
import type { ArtistFollow } from "./types";
import {
  ensureFollowsImportedFromFiles,
  shouldUseSupabase,
} from "@/lib/supabase/registry-backend";
import {
  supabaseFollowArtist,
  supabaseGetAllFollows,
  supabaseGetFollowerCount,
  supabaseGetFollowingArtistIds,
  supabaseGetFollowingCount,
  supabaseImportFollows,
  supabaseIsFollowingArtist,
  supabaseListFollowersForArtist,
  supabaseListFollowingForUser,
  supabaseListRecentFollowersForArtist,
  supabaseUnfollowArtist,
} from "@/lib/supabase/follows-store";

const LOCAL_FILE = path.join(process.cwd(), "data", "follows.json");
const SERVERLESS_FILE = path.join("/tmp", "groundcover", "follows.json");

function isLocalDev(): boolean {
  return process.env.NODE_ENV !== "production";
}

function getFilePath(): string {
  return isLocalDev() ? LOCAL_FILE : SERVERLESS_FILE;
}

async function readFollowsFile(): Promise<ArtistFollow[]> {
  const filePath = getFilePath();
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    return JSON.parse(raw) as ArtistFollow[];
  } catch {
    return [];
  }
}

async function writeFollowsFile(follows: ArtistFollow[]): Promise<void> {
  const filePath = getFilePath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(follows, null, 2), "utf-8");
}

async function importFollowsFromFileIfNeeded(): Promise<void> {
  await ensureFollowsImportedFromFiles(async () => {
    const fileFollows = await readFollowsFile();
    if (fileFollows.length === 0) return;
    await supabaseImportFollows(fileFollows);
  });
}

export async function getFollowingArtistIds(followerUserId: string): Promise<string[]> {
  if (shouldUseSupabase()) {
    await importFollowsFromFileIfNeeded();
    return supabaseGetFollowingArtistIds(followerUserId);
  }
  const follows = await readFollowsFile();
  return follows
    .filter((entry) => entry.followerUserId === followerUserId)
    .map((entry) => entry.artistUserId);
}

export async function isFollowingArtist(
  followerUserId: string,
  artistUserId: string,
): Promise<boolean> {
  if (shouldUseSupabase()) {
    await importFollowsFromFileIfNeeded();
    return supabaseIsFollowingArtist(followerUserId, artistUserId);
  }
  const follows = await readFollowsFile();
  return follows.some(
    (entry) =>
      entry.followerUserId === followerUserId && entry.artistUserId === artistUserId,
  );
}

export async function getFollowerCount(artistUserId: string): Promise<number> {
  if (shouldUseSupabase()) {
    await importFollowsFromFileIfNeeded();
    return supabaseGetFollowerCount(artistUserId);
  }
  const follows = await readFollowsFile();
  return follows.filter((entry) => entry.artistUserId === artistUserId).length;
}

export async function getFollowingCount(followerUserId: string): Promise<number> {
  if (shouldUseSupabase()) {
    await importFollowsFromFileIfNeeded();
    return supabaseGetFollowingCount(followerUserId);
  }
  const follows = await readFollowsFile();
  return follows.filter((entry) => entry.followerUserId === followerUserId).length;
}

export async function listFollowersForArtist(
  artistUserId: string,
  limit = 50,
): Promise<ArtistFollow[]> {
  if (shouldUseSupabase()) {
    await importFollowsFromFileIfNeeded();
    return supabaseListFollowersForArtist(artistUserId, limit);
  }
  const follows = await readFollowsFile();
  return follows
    .filter((entry) => entry.artistUserId === artistUserId)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, limit);
}

export async function listFollowingForUser(
  followerUserId: string,
  limit = 100,
): Promise<ArtistFollow[]> {
  if (shouldUseSupabase()) {
    await importFollowsFromFileIfNeeded();
    return supabaseListFollowingForUser(followerUserId, limit);
  }
  const follows = await readFollowsFile();
  return follows
    .filter((entry) => entry.followerUserId === followerUserId)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, limit);
}

export async function listRecentFollowersForArtist(
  artistUserId: string,
  sinceMs: number,
  limit = 20,
): Promise<ArtistFollow[]> {
  if (shouldUseSupabase()) {
    await importFollowsFromFileIfNeeded();
    return supabaseListRecentFollowersForArtist(artistUserId, sinceMs, limit);
  }
  const follows = await readFollowsFile();
  return follows
    .filter((entry) => entry.artistUserId === artistUserId && entry.createdAt >= sinceMs)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, limit);
}

export async function followArtist(
  followerUserId: string,
  artistUserId: string,
): Promise<ArtistFollow> {
  if (shouldUseSupabase()) {
    await importFollowsFromFileIfNeeded();
    return supabaseFollowArtist(followerUserId, artistUserId);
  }
  const follows = await readFollowsFile();
  const existing = follows.find(
    (entry) =>
      entry.followerUserId === followerUserId && entry.artistUserId === artistUserId,
  );
  if (existing) return existing;

  const record: ArtistFollow = {
    followerUserId,
    artistUserId,
    createdAt: Date.now(),
  };
  follows.push(record);
  await writeFollowsFile(follows);
  return record;
}

export async function unfollowArtist(
  followerUserId: string,
  artistUserId: string,
): Promise<boolean> {
  if (shouldUseSupabase()) {
    await importFollowsFromFileIfNeeded();
    return supabaseUnfollowArtist(followerUserId, artistUserId);
  }
  const follows = await readFollowsFile();
  const index = follows.findIndex(
    (entry) =>
      entry.followerUserId === followerUserId && entry.artistUserId === artistUserId,
  );
  if (index < 0) return false;
  follows.splice(index, 1);
  await writeFollowsFile(follows);
  return true;
}

export async function syncFollows(
  followerUserId: string,
  artistUserIds: string[],
): Promise<string[]> {
  const unique = Array.from(new Set(artistUserIds.filter(Boolean)));
  for (const artistUserId of unique) {
    if (artistUserId === followerUserId) continue;
    await followArtist(followerUserId, artistUserId);
  }
  return getFollowingArtistIds(followerUserId);
}

/** Used once on Supabase bootstrap to import file data. */
export async function getAllFollowsForImport(): Promise<ArtistFollow[]> {
  if (shouldUseSupabase()) {
    return supabaseGetAllFollows();
  }
  return readFollowsFile();
}

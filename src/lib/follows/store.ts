import { promises as fs } from "fs";
import path from "path";
import type { ArtistFollow } from "./types";

const LOCAL_FILE = path.join(process.cwd(), "data", "follows.json");
const SERVERLESS_FILE = path.join("/tmp", "groundcover", "follows.json");

function isLocalDev(): boolean {
  return process.env.NODE_ENV !== "production";
}

function getFilePath(): string {
  return isLocalDev() ? LOCAL_FILE : SERVERLESS_FILE;
}

async function readFollows(): Promise<ArtistFollow[]> {
  const filePath = getFilePath();
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    return JSON.parse(raw) as ArtistFollow[];
  } catch {
    return [];
  }
}

async function writeFollows(follows: ArtistFollow[]): Promise<void> {
  const filePath = getFilePath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(follows, null, 2), "utf-8");
}

export async function getFollowingArtistIds(followerUserId: string): Promise<string[]> {
  const follows = await readFollows();
  return follows
    .filter((entry) => entry.followerUserId === followerUserId)
    .map((entry) => entry.artistUserId);
}

export async function isFollowingArtist(
  followerUserId: string,
  artistUserId: string,
): Promise<boolean> {
  const follows = await readFollows();
  return follows.some(
    (entry) =>
      entry.followerUserId === followerUserId && entry.artistUserId === artistUserId,
  );
}

export async function getFollowerCount(artistUserId: string): Promise<number> {
  const follows = await readFollows();
  return follows.filter((entry) => entry.artistUserId === artistUserId).length;
}

export async function followArtist(
  followerUserId: string,
  artistUserId: string,
): Promise<ArtistFollow> {
  const follows = await readFollows();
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
  await writeFollows(follows);
  return record;
}

export async function unfollowArtist(
  followerUserId: string,
  artistUserId: string,
): Promise<boolean> {
  const follows = await readFollows();
  const index = follows.findIndex(
    (entry) =>
      entry.followerUserId === followerUserId && entry.artistUserId === artistUserId,
  );
  if (index < 0) return false;
  follows.splice(index, 1);
  await writeFollows(follows);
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

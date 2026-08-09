import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import type { Announcement, CreateAnnouncementInput } from "./types";

const LOCAL_DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_FILE = path.join(LOCAL_DATA_DIR, "announcements.json");
const SERVERLESS_DIR = path.join("/tmp", "groundcover");
const SERVERLESS_FILE = path.join(SERVERLESS_DIR, "announcements.json");

function isLocalDev(): boolean {
  return process.env.NODE_ENV !== "production";
}

function getFilePath(): string {
  return isLocalDev() ? LOCAL_FILE : SERVERLESS_FILE;
}

async function readAnnouncements(): Promise<Announcement[]> {
  const filePath = getFilePath();
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    return JSON.parse(raw) as Announcement[];
  } catch {
    return [];
  }
}

async function writeAnnouncements(announcements: Announcement[]): Promise<void> {
  const filePath = getFilePath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(announcements, null, 2), "utf-8");
}

export async function listAnnouncements(): Promise<Announcement[]> {
  const announcements = await readAnnouncements();
  return announcements.sort((a, b) => b.createdAt - a.createdAt);
}

export async function createAnnouncement(
  input: CreateAnnouncementInput,
  author: { userId: string; name: string; image?: string | null },
): Promise<Announcement> {
  const announcements = await readAnnouncements();
  const now = Date.now();
  const announcement: Announcement = {
    id: randomUUID(),
    kind: input.kind,
    title: input.title.trim(),
    body: input.body?.trim() || undefined,
    mediaUrl: input.mediaUrl.trim(),
    authorUserId: author.userId,
    authorName: author.name,
    authorImage: author.image ?? null,
    isLive: input.kind === "live" || Boolean(input.isLive),
    createdAt: now,
    updatedAt: now,
  };
  announcements.unshift(announcement);
  await writeAnnouncements(announcements);
  return announcement;
}

export async function deleteAnnouncement(id: string, userId: string): Promise<boolean> {
  const announcements = await readAnnouncements();
  const index = announcements.findIndex(
    (item) => item.id === id && item.authorUserId === userId,
  );
  if (index === -1) return false;
  announcements.splice(index, 1);
  await writeAnnouncements(announcements);
  return true;
}

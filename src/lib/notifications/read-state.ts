const LAST_SEEN_KEY = "groundcover.notifications.lastSeenAt";
const SEEN_PREMIERE_IDS_KEY = "groundcover.notifications.seenPremiereIds";
const SEEN_FOLLOWER_IDS_KEY = "groundcover.notifications.seenFollowerIds";

export function getNotificationsLastSeenAt(): number {
  if (typeof window === "undefined") return 0;
  const raw = window.localStorage.getItem(LAST_SEEN_KEY);
  const parsed = raw ? Number(raw) : 0;
  return Number.isFinite(parsed) ? parsed : 0;
}

export function getSeenPremiereIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(SEEN_PREMIERE_IDS_KEY);
    const parsed = raw ? (JSON.parse(raw) as string[]) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

export function getSeenFollowerIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(SEEN_FOLLOWER_IDS_KEY);
    const parsed = raw ? (JSON.parse(raw) as string[]) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

export function markNotificationsSeenAt(timestamp = Date.now()): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LAST_SEEN_KEY, String(timestamp));
}

export function markPremiereIdsSeen(ids: string[]): void {
  if (typeof window === "undefined") return;
  const merged = new Set([...getSeenPremiereIds(), ...ids]);
  window.localStorage.setItem(SEEN_PREMIERE_IDS_KEY, JSON.stringify([...merged]));
}

export function markFollowerIdsSeen(ids: string[]): void {
  if (typeof window === "undefined") return;
  const merged = new Set([...getSeenFollowerIds(), ...ids]);
  window.localStorage.setItem(SEEN_FOLLOWER_IDS_KEY, JSON.stringify([...merged]));
}

export function countUnreadAnnouncements(
  items: { createdAt: number }[],
  lastSeenAt: number,
): number {
  return items.filter((item) => item.createdAt > lastSeenAt).length;
}

export function countUnreadPremieres(ids: string[], seenIds: Set<string>): number {
  return ids.filter((id) => !seenIds.has(id)).length;
}

export function countUnreadFollowers(ids: string[], seenIds: Set<string>): number {
  return ids.filter((id) => !seenIds.has(id)).length;
}

export function markAllNotificationsRead(input: {
  announcementTimestamps: number[];
  premiereIds: string[];
  followerIds?: string[];
}): number {
  const seenAt = Math.max(Date.now(), ...input.announcementTimestamps, 0);
  markNotificationsSeenAt(seenAt);
  markPremiereIdsSeen(input.premiereIds);
  if (input.followerIds) {
    markFollowerIdsSeen(input.followerIds);
  }
  return seenAt;
}

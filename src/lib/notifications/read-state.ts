const STORAGE_KEY = "groundcover.notifications.lastSeenAt";

export function getNotificationsLastSeenAt(): number {
  if (typeof window === "undefined") return 0;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  const parsed = raw ? Number(raw) : 0;
  return Number.isFinite(parsed) ? parsed : 0;
}

export function markNotificationsSeenAt(timestamp = Date.now()): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, String(timestamp));
}

export function countUnread(items: { createdAt: number }[], lastSeenAt: number): number {
  return items.filter((item) => item.createdAt > lastSeenAt).length;
}

const STORAGE_KEY = "groundcover-premiere-follows";

export function getFollowedRapDevIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function isFollowingRapDev(userId: string): boolean {
  return getFollowedRapDevIds().includes(userId);
}

export function setFollowRapDev(userId: string, enabled: boolean): string[] {
  const current = new Set(getFollowedRapDevIds());
  if (enabled) {
    current.add(userId);
  } else {
    current.delete(userId);
  }
  const next = Array.from(current);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent("groundcover:premiere-follows"));
  return next;
}

export function toggleFollowRapDev(userId: string): boolean {
  const enabled = !isFollowingRapDev(userId);
  setFollowRapDev(userId, enabled);
  return enabled;
}

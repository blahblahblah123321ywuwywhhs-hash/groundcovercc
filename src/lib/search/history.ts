const STORAGE_KEY = "groundcover-search-history";
const MAX_ITEMS = 8;

export function getSearchHistory(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function addSearchHistory(query: string): void {
  const trimmed = query.trim();
  if (!trimmed) return;
  const existing = getSearchHistory().filter((item) => item !== trimmed);
  const next = [trimmed, ...existing].slice(0, MAX_ITEMS);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

export function clearSearchHistory(): void {
  localStorage.removeItem(STORAGE_KEY);
}

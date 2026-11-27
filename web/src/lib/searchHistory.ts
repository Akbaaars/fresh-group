const STORAGE_KEY = 'fresh-group.search-history.v1';
const LIMIT = 6;

export function readSearchHistory(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string').slice(0, LIMIT);
  } catch {
    return [];
  }
}

export function recordSearch(term: string): string[] {
  const clean = term.trim();
  if (!clean) return readSearchHistory();
  const next = [
    clean,
    ...readSearchHistory().filter((item) => item.toLowerCase() !== clean.toLowerCase()),
  ].slice(0, LIMIT);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Penyimpanan penuh atau diblokir: riwayat cukup untuk sesi ini.
  }
  return next;
}

export function clearSearchHistory(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Tidak ada yang bisa dilakukan bila penyimpanan diblokir.
  }
}

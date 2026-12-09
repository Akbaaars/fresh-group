const SAVED_PRODUCTS_PREFIX = 'fresh-group.saved-products.v1:';

function storageKey(accountKey: string): string {
  const safe = accountKey.trim() || 'guest';
  return `${SAVED_PRODUCTS_PREFIX}${safe}`;
}

export function loadSavedProductIds(accountKey: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(storageKey(accountKey));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(
        parsed.filter((entry): entry is string => typeof entry === 'string' && entry.trim() !== ''),
      ),
    );
  } catch {
    return [];
  }
}

export function saveSavedProductIds(accountKey: string, ids: readonly string[]): void {
  if (typeof window === 'undefined') return;
  try {
    const unique = Array.from(new Set(ids.filter((entry) => entry.trim().length > 0)));
    window.localStorage.setItem(storageKey(accountKey), JSON.stringify(unique));
  } catch {
    // Abaikan jika penyimpanan browser terbatas
  }
}

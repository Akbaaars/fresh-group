import type { Fulfillment } from '../types';

const STORAGE_KEY = 'fresh-group.branch.v1';

export interface BranchPref {
  branchId: string;
  fulfillment: Fulfillment;
}

/** Pilihan cabang perangkat. Disimpan agar gerbang lokasi tidak muncul tiap muat. */
export function readBranchPref(): BranchPref | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const record = parsed as Record<string, unknown>;
    const branchId = typeof record.branchId === 'string' ? record.branchId.trim() : '';
    if (!branchId) return null;
    return {
      branchId,
      fulfillment: record.fulfillment === 'pickup' ? 'pickup' : 'delivery',
    };
  } catch {
    return null;
  }
}

export function saveBranchPref(pref: BranchPref): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pref));
  } catch {
    // Penyimpanan diblokir: pilihan tetap berlaku selama tab ini terbuka.
  }
}

export function clearBranchPref(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Abaikan jika penyimpanan lokal dibatasi browser.
  }
}

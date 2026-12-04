import type { ApiMemberProfile } from './api';

export type MemberTier = 'SILVER' | 'GOLD';

export interface SessionMember {
  id: string;
  name: string;
  memberCode: string;
  phoneMasked: string;
  points: number;
  tier?: MemberTier;
  freshStar?: number;
  stamp?: number;
  /** Tanggal ISO (YYYY-MM-DD) sejak member terdaftar. */
  memberSince?: string;
  voucherCount?: number;
}

export interface Session {
  token: string;
  expiresAt: number;
  member: SessionMember;
}

export function normalizeMemberTier(tier?: string): MemberTier {
  if (tier && tier.toUpperCase().includes('GOLD')) {
    return 'GOLD';
  }
  return 'SILVER';
}

export function memberTierLabel(tier?: string): 'Silver' | 'Gold' {
  return normalizeMemberTier(tier) === 'GOLD' ? 'Gold' : 'Silver';
}

/** Memetakan profil member dari API ke bentuk sesi yang dipakai UI. */
export function memberFromProfile(profile: ApiMemberProfile): SessionMember {
  return {
    id: profile.id,
    name: profile.full_name,
    memberCode: profile.member_code,
    phoneMasked: profile.phone_masked,
    points: profile.points_balance,
    tier: normalizeMemberTier(profile.tier),
    freshStar: profile.fresh_star,
    stamp: profile.stamp,
    memberSince: profile.member_since,
    voucherCount: profile.voucher_count,
  };
}

export function displayMemberName(name: string): string {
  const trimmed = name.trim();
  // Sesi lama menyimpan nama seed sebelumnya; tampilkan nama akun yang berlaku.
  if (trimmed === 'Beta Tester') return 'Budi Santoso';
  return trimmed || 'Member Fresh';
}

const STORAGE_KEY = 'fresh-group.session.v1';

function isSessionMember(value: unknown): value is SessionMember {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  const optionalText = (key: string): boolean =>
    record[key] === undefined || typeof record[key] === 'string';
  const optionalNumber = (key: string): boolean =>
    record[key] === undefined || typeof record[key] === 'number';
  return (
    typeof record.id === 'string' &&
    typeof record.name === 'string' &&
    typeof record.memberCode === 'string' &&
    typeof record.phoneMasked === 'string' &&
    typeof record.points === 'number' &&
    optionalText('tier') &&
    optionalText('memberSince') &&
    optionalNumber('freshStar') &&
    optionalNumber('stamp') &&
    optionalNumber('voucherCount')
  );
}

function isSession(value: unknown): value is Session {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.token === 'string' &&
    typeof record.expiresAt === 'number' &&
    isSessionMember(record.member)
  );
}

export function loadSession(): Session | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isSession(parsed) || parsed.expiresAt <= Date.now()) {
      window.localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(session: Session): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}

import type { ApiMemberProfile } from './api';

export type MemberTier = 'SILVER' | 'GOLD';
export type SessionRole = 'customer' | 'branch_admin' | 'courier' | 'owner';

export interface SessionMember {
  id: string;
  name: string;
  memberCode: string;
  phoneNumber?: string;
  phoneMasked: string;
  email?: string;
  birthDate?: string;
  points: number;
  role?: SessionRole;
  assignedBranchId?: string | null;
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

const VALID_ROLES = new Set<string>(['customer', 'branch_admin', 'courier', 'owner']);

function normalizeSessionRole(role?: string): SessionRole | undefined {
  if (role === 'customer' || role === 'branch_admin' || role === 'courier' || role === 'owner') {
    return role;
  }
  return undefined;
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
    phoneNumber: profile.phone_number,
    phoneMasked: profile.phone_masked,
    email: profile.email ?? '',
    birthDate: profile.birth_date ?? '',
    points: profile.points_balance,
    role: normalizeSessionRole(profile.role),
    assignedBranchId: profile.assigned_branch_id ?? null,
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

function decodeBase64Url(segment: string): string | null {
  try {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + '='.repeat(padLength);
    return window.atob(padded);
  } catch {
    return null;
  }
}

/**
 * Memeriksa struktur dan masa berlaku token JWT di sisi klien sebelum
 * mengizinkan rute terlindungi. Verifikasi kriptografi penuh tetap dilakukan server.
 */
export function isValidJwtToken(token: string, nowMs = Date.now()): boolean {
  const trimmed = token.trim();
  if (!trimmed) return false;
  const parts = trimmed.split('.');
  if (parts.length !== 3) return false;
  const [headerPart, payloadPart, signaturePart] = parts;
  if (!headerPart || !payloadPart || !signaturePart) return false;
  if (!/^[A-Za-z0-9_-]+$/.test(headerPart) || !/^[A-Za-z0-9_-]+$/.test(signaturePart)) {
    return false;
  }

  const decodedPayload = decodeBase64Url(payloadPart);
  if (!decodedPayload) return false;

  try {
    const payload: unknown = JSON.parse(decodedPayload);
    if (typeof payload !== 'object' || payload === null) return false;
    const record = payload as Record<string, unknown>;
    if (typeof record.sub !== 'string' || record.sub.trim().length === 0) return false;
    if (typeof record.role !== 'string' || !VALID_ROLES.has(record.role)) return false;
    if (typeof record.exp !== 'number' || !Number.isFinite(record.exp)) return false;
    return record.exp * 1000 > nowMs;
  } catch {
    return false;
  }
}

export function isSessionValid(
  session: Session | null | undefined,
  nowMs = Date.now(),
): session is Session {
  if (!session) return false;
  if (!Number.isFinite(session.expiresAt) || session.expiresAt <= nowMs) return false;
  return isValidJwtToken(session.token, nowMs);
}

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
    (record.role === undefined ||
      (typeof record.role === 'string' && VALID_ROLES.has(record.role))) &&
    (record.assignedBranchId === undefined ||
      record.assignedBranchId === null ||
      typeof record.assignedBranchId === 'string') &&
    optionalText('phoneNumber') &&
    optionalText('email') &&
    optionalText('birthDate') &&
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
    if (!isSession(parsed) || !isSessionValid(parsed)) {
      window.localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Abaikan jika penyimpanan lokal tidak tersedia.
    }
    return null;
  }
}

export function saveSession(session: Session): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

const LEGACY_ACCOUNT_STORAGE_KEYS = [
  'fresh-group.profile.v1',
  'fresh-group.addresses.v1',
  'fresh-group.voucher-wallet.v1',
  'fresh-group.point-mutations.v1',
  'fresh-group.points-delta.v1',
  'fresh-group.courier-status.v1',
  'fresh-group.order-cancellations.v1',
  'fresh-group.order-reviews.v1',
] as const;

export function clearLegacyAccountCaches(): void {
  try {
    for (const key of LEGACY_ACCOUNT_STORAGE_KEYS) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Abaikan jika penyimpanan lokal dibatasi browser.
  }
}

export function clearSession(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    clearLegacyAccountCaches();
  } catch {
    // Abaikan jika penyimpanan lokal dibatasi browser.
  }
}

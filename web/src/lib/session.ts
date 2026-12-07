import type { ApiMemberProfile } from './api';

export type MemberTier = 'SILVER' | 'GOLD';
export type SessionRole = 'customer' | 'branch_admin' | 'hq_admin' | 'courier';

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

const VALID_ROLES = new Set<string>(['customer', 'branch_admin', 'hq_admin', 'courier']);

function normalizeSessionRole(role?: string): SessionRole | undefined {
  if (role === 'customer' || role === 'branch_admin' || role === 'hq_admin' || role === 'courier') {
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
  return trimmed || 'Member Fresh';
}

const STORAGE_KEY = 'auth_token';
const LEGACY_SESSION_KEY = 'fresh-group.session.v1';

export function getStoredAuthToken(): string | null {
  try {
    const token = window.localStorage.getItem(STORAGE_KEY);
    return token && token.trim().length > 0 ? token.trim() : null;
  } catch {
    return null;
  }
}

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

function decodeJwtClaims(token: string): {
  sub: string;
  role: SessionRole;
  assignedBranchId: string | null;
  expiresAt: number;
} | null {
  const trimmed = token.trim();
  if (!trimmed) return null;
  const parts = trimmed.split('.');
  if (parts.length !== 3) return null;
  const [headerPart, payloadPart, signaturePart] = parts;
  if (!headerPart || !payloadPart || !signaturePart) return null;
  if (!/^[A-Za-z0-9_-]+$/.test(headerPart) || !/^[A-Za-z0-9_-]+$/.test(signaturePart)) {
    return null;
  }

  const decodedPayload = decodeBase64Url(payloadPart);
  if (!decodedPayload) return null;

  try {
    const payload: unknown = JSON.parse(decodedPayload);
    if (typeof payload !== 'object' || payload === null) return null;
    const record = payload as Record<string, unknown>;
    if (typeof record.sub !== 'string' || record.sub.trim().length === 0) return null;
    const role = typeof record.role === 'string' ? normalizeSessionRole(record.role) : undefined;
    if (!role) return null;
    if (typeof record.exp !== 'number' || !Number.isFinite(record.exp)) return null;
    const assignedBranchId =
      typeof record.assigned_branch_id === 'string' ? record.assigned_branch_id : null;
    return {
      sub: record.sub,
      role,
      assignedBranchId,
      expiresAt: record.exp * 1000,
    };
  } catch {
    return null;
  }
}

export function loadSession(): Session | null {
  try {
    window.localStorage.removeItem(LEGACY_SESSION_KEY);
    const token = window.localStorage.getItem(STORAGE_KEY);
    if (!token) return null;
    const claims = decodeJwtClaims(token);
    if (!claims || claims.expiresAt <= Date.now()) {
      window.localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return {
      token,
      expiresAt: claims.expiresAt,
      member: {
        id: claims.sub,
        name: '',
        memberCode: '',
        phoneMasked: '',
        points: 0,
        role: claims.role,
        assignedBranchId: claims.assignedBranchId,
      },
    };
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
  window.localStorage.removeItem(LEGACY_SESSION_KEY);
  window.localStorage.setItem(STORAGE_KEY, session.token);
}

const LEGACY_ACCOUNT_STORAGE_KEYS = [
  'fresh-group.session.v1',
  'fresh-group.profile.v1',
  'fresh-group.addresses.v1',
  'fresh-group.voucher-wallet.v1',
  'fresh-group.point-mutations.v1',
  'fresh-group.points-delta.v1',
  'fresh-group.courier-status.v1',
  'fresh-group.order-cancellations.v1',
  'fresh-group.order-reviews.v1',
] as const;

const LEGACY_BUSINESS_PREFIXES = [
  'fresh-group.order-cancellations.v2:',
  'fresh-group.order-reviews.v2:',
  'fresh-group.courier-status.v2:',
] as const;

export function clearLegacyAccountCaches(): void {
  try {
    for (const key of LEGACY_ACCOUNT_STORAGE_KEYS) {
      window.localStorage.removeItem(key);
    }
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && LEGACY_BUSINESS_PREFIXES.some((prefix) => key.startsWith(prefix))) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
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

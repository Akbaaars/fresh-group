export interface SessionMember {
  id: string;
  name: string;
  memberCode: string;
  phoneMasked: string;
  points: number;
}

export interface Session {
  token: string;
  expiresAt: number;
  member: SessionMember;
}

export function displayMemberName(name: string): string {
  return name === 'Beta Tester' ? 'Member Fresh' : name;
}

const STORAGE_KEY = 'fresh-group.session.v1';

function isSessionMember(value: unknown): value is SessionMember {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    typeof record.name === 'string' &&
    typeof record.memberCode === 'string' &&
    typeof record.phoneMasked === 'string' &&
    typeof record.points === 'number'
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

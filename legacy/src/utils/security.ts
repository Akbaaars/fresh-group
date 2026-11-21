import crypto from 'node:crypto';

export function maskPhoneNumber(phone: string): string {
  const clean = phone.trim();
  if (clean.length <= 6) return '****';
  return `${clean.slice(0, 4)}****${clean.slice(-3)}`;
}

export function signHmacPayload(
  secret: string,
  timestampMs: number,
  rawBody: string
): string {
  return crypto
    .createHmac('sha256', secret)
    .update(`${timestampMs}.${rawBody}`)
    .digest('hex');
}

export function verifyHmacSignature(params: {
  secret: string;
  signatureHeader: string | undefined;
  timestampHeader: string | undefined;
  rawBody: string;
  nowMs?: number;
  maxSkewMs?: number;
}): { valid: boolean; reason: string | null } {
  const {
    secret,
    signatureHeader,
    timestampHeader,
    rawBody,
    nowMs = Date.now(),
    maxSkewMs = 5 * 60 * 1000,
  } = params;

  if (!signatureHeader || !timestampHeader) {
    return { valid: false, reason: 'Header X-Signature atau X-Timestamp tidak ditemukan.' };
  }

  const ts = Number(timestampHeader);
  if (!Number.isFinite(ts) || Math.abs(nowMs - ts) > maxSkewMs) {
    return { valid: false, reason: 'Timestamp kedaluwarsa (> 5 menit replay window).' };
  }

  const expected = signHmacPayload(secret, ts, rawBody);
  const sigBuf = Buffer.from(signatureHeader, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');

  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false, reason: 'Tanda tangan HMAC-SHA256 tidak valid.' };
  }

  return { valid: true, reason: null };
}

export interface OtpRateRecord {
  timestamps: number[];
  code: string | null;
  expiresAt: number;
  failedAttempts: number;
  lockedUntil: number;
}

export function checkOtpRateLimit(
  record: OtpRateRecord | undefined,
  nowMs: number,
  windowMs = 10 * 60 * 1000,
  maxRequests = 3
): { allowed: boolean; remainingRequests: number; recentTimestamps: number[] } {
  const recent = (record?.timestamps ?? []).filter((t) => nowMs - t < windowMs);
  if (recent.length >= maxRequests) {
    return { allowed: false, remainingRequests: 0, recentTimestamps: recent };
  }
  return {
    allowed: true,
    remainingRequests: maxRequests - recent.length - 1,
    recentTimestamps: [...recent, nowMs],
  };
}

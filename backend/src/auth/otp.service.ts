import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DATABASE, type Database } from '../database/database.types.js';
import { AUTH_CONFIG, type AuthConfig } from './auth.config.js';
import { maskPhone } from './otp.schema.js';
import { signAccessToken } from './tokens.js';

const OTP_TTL_SECONDS = 300;
const PHONE_LIMIT = 3;
const PHONE_WINDOW_MINUTES = 10;
const IP_LIMIT = 10;
const IP_WINDOW_MINUTES = 60;
const MAX_ATTEMPTS = 5;
const LOCK_SECONDS = 300;

interface RateRow {
  count: number;
  retry_after: number;
}

interface ChallengeRow {
  id: string;
  code_hash: string;
  attempts: number;
  expires_at: Date | string;
}

interface MemberRow {
  id: string;
  full_name: string;
  member_code: string;
  phone_number: string;
  email: string;
  birth_date: Date | string | null;
  points_balance: number;
  role: string;
  tier: string;
  fresh_star: number;
  stamp: number;
  member_since: Date | string;
  voucher_count: number;
}

type VerifyOutcome =
  | { kind: 'ok'; member: MemberRow }
  | { kind: 'not_requested' }
  | { kind: 'expired' }
  | { kind: 'locked'; retryAfter: number }
  | { kind: 'wrong'; attemptsLeft: number }
  | { kind: 'member_missing' }
  | { kind: 'forbidden_role' };

export interface RequestOtpResponse {
  delivery: 'simulated';
  masked_phone: string;
  expires_in_seconds: number;
  simulated_code: string;
  notice: string;
}

export interface VerifyOtpResponse {
  access_token: string;
  token_type: 'Bearer';
  expires_in: number;
  member: {
    id: string;
    full_name: string;
    member_code: string;
    phone_number: string;
    phone_masked: string;
    email: string;
    birth_date: string;
    points_balance: number;
    role: 'customer';
    tier: string;
    fresh_star: number;
    stamp: number;
    member_since: string;
    voucher_count: number;
  };
}

function normalizeTier(raw: string): 'SILVER' | 'GOLD' {
  return raw.toUpperCase().includes('GOLD') ? 'GOLD' : 'SILVER';
}

function codeHash(secret: string, phone: string, code: string): string {
  return createHmac('sha256', secret).update(`${phone}:${code}`).digest('hex');
}

function hashMatches(expected: string, actual: string): boolean {
  const left = Buffer.from(expected, 'hex');
  const right = Buffer.from(actual, 'hex');
  return left.length === right.length && timingSafeEqual(left, right);
}

function secondsUntil(value: Date | string): number {
  return Math.max(1, Math.ceil((new Date(value).getTime() - Date.now()) / 1000));
}

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  async request(phone: string, requestIp: string): Promise<RequestOtpResponse> {
    const phoneRate = await this.db.query<RateRow>(
      `SELECT COUNT(*)::int AS count,
              COALESCE(CEIL(EXTRACT(EPOCH FROM (MIN(created_at) + $2::interval - NOW()))), 0)::int AS retry_after
       FROM otp_challenges
       WHERE phone_number = $1 AND created_at > NOW() - $2::interval`,
      [phone, `${PHONE_WINDOW_MINUTES} minutes`],
    );
    if ((phoneRate.rows[0]?.count ?? 0) >= PHONE_LIMIT) {
      throw this.rateLimited(
        `Terlalu banyak permintaan OTP untuk nomor ini. Coba lagi dalam ${PHONE_WINDOW_MINUTES} menit.`,
        phoneRate.rows[0]?.retry_after ?? PHONE_WINDOW_MINUTES * 60,
      );
    }

    const ipRate = await this.db.query<RateRow>(
      `SELECT COUNT(*)::int AS count,
              COALESCE(CEIL(EXTRACT(EPOCH FROM (MIN(created_at) + $2::interval - NOW()))), 0)::int AS retry_after
       FROM otp_challenges
       WHERE request_ip = $1 AND created_at > NOW() - $2::interval`,
      [requestIp, `${IP_WINDOW_MINUTES} minutes`],
    );
    if ((ipRate.rows[0]?.count ?? 0) >= IP_LIMIT) {
      throw this.rateLimited(
        'Terlalu banyak permintaan OTP dari jaringan ini. Coba lagi beberapa saat.',
        ipRate.rows[0]?.retry_after ?? IP_WINDOW_MINUTES * 60,
      );
    }

    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const hash = codeHash(this.config.jwtSecret, phone, code);

    await this.db.withTransaction(async (tx) => {
      await tx.query(
        `UPDATE otp_challenges SET consumed_at = NOW()
         WHERE phone_number = $1 AND consumed_at IS NULL`,
        [phone],
      );
      await tx.query(
        `INSERT INTO otp_challenges (phone_number, code_hash, request_ip, expires_at)
         VALUES ($1, $2, $3, NOW() + $4::interval)`,
        [phone, hash, requestIp, `${OTP_TTL_SECONDS} seconds`],
      );
    });

    this.logger.warn(`OTP simulasi untuk ${maskPhone(phone)}: ${code} (berlaku 5 menit)`);

    return {
      delivery: 'simulated',
      masked_phone: maskPhone(phone),
      expires_in_seconds: OTP_TTL_SECONDS,
      simulated_code: code,
      notice:
        'Pengiriman WhatsApp belum aktif. Kode ini ditampilkan langsung sebagai mode simulasi.',
    };
  }

  async verify(phone: string, code: string): Promise<VerifyOtpResponse> {
    const hash = codeHash(this.config.jwtSecret, phone, code);

    const outcome = await this.db.withTransaction<VerifyOutcome>(async (tx) => {
      const result = await tx.query<ChallengeRow>(
        `SELECT id, code_hash, attempts, expires_at
         FROM otp_challenges
         WHERE phone_number = $1 AND consumed_at IS NULL
         ORDER BY created_at DESC
         LIMIT 1
         FOR UPDATE`,
        [phone],
      );
      const challenge = result.rows[0];
      if (!challenge) {
        return { kind: 'not_requested' };
      }

      if (challenge.attempts >= MAX_ATTEMPTS) {
        return { kind: 'locked', retryAfter: secondsUntil(challenge.expires_at) };
      }

      if (new Date(challenge.expires_at).getTime() <= Date.now()) {
        await tx.query('UPDATE otp_challenges SET consumed_at = NOW() WHERE id = $1', [
          challenge.id,
        ]);
        return { kind: 'expired' };
      }

      if (!hashMatches(challenge.code_hash, hash)) {
        const attempts = challenge.attempts + 1;
        if (attempts >= MAX_ATTEMPTS) {
          await tx.query(
            `UPDATE otp_challenges
             SET attempts = $2, expires_at = GREATEST(expires_at, NOW() + $3::interval)
             WHERE id = $1`,
            [challenge.id, attempts, `${LOCK_SECONDS} seconds`],
          );
          return { kind: 'locked', retryAfter: LOCK_SECONDS };
        }
        await tx.query('UPDATE otp_challenges SET attempts = $2 WHERE id = $1', [
          challenge.id,
          attempts,
        ]);
        return { kind: 'wrong', attemptsLeft: MAX_ATTEMPTS - attempts };
      }

      await tx.query('UPDATE otp_challenges SET consumed_at = NOW() WHERE id = $1', [challenge.id]);

      const memberResult = await tx.query<MemberRow>(
        `SELECT u.id, u.full_name, u.member_code, u.phone_number, u.email, u.birth_date,
                u.points_balance, u.role, u.tier, u.fresh_star, u.stamp, u.member_since,
                (SELECT COUNT(*)::int FROM user_vouchers uv
                 WHERE uv.user_id = u.id AND uv.status = 'available') AS voucher_count
         FROM users u WHERE u.phone_number = $1`,
        [phone],
      );
      const member = memberResult.rows[0];
      if (!member) {
        return { kind: 'member_missing' };
      }
      if (member.role !== 'customer') {
        return { kind: 'forbidden_role' };
      }
      return { kind: 'ok', member };
    });

    switch (outcome.kind) {
      case 'ok': {
        const member = outcome.member;
        const token = signAccessToken(
          { sub: member.id, role: 'customer', assigned_branch_id: null },
          this.config.jwtSecret,
          this.config.jwtTtlHours,
        );
        return {
          access_token: token,
          token_type: 'Bearer',
          expires_in: this.config.jwtTtlHours * 3600,
          member: {
            id: member.id,
            full_name: member.full_name,
            member_code: member.member_code,
            phone_number: member.phone_number,
            phone_masked: maskPhone(member.phone_number),
            email: member.email ?? '',
            birth_date: member.birth_date
              ? new Date(member.birth_date).toISOString().slice(0, 10)
              : '',
            points_balance: member.points_balance,
            role: 'customer',
            tier: normalizeTier(member.tier),
            fresh_star: member.fresh_star,
            stamp: member.stamp,
            member_since: new Date(member.member_since).toISOString().slice(0, 10),
            voucher_count: member.voucher_count,
          },
        };
      }
      case 'not_requested':
        throw new BadRequestException({
          error: 'OTP_NOT_REQUESTED',
          message: 'Minta kode OTP terlebih dahulu.',
        });
      case 'expired':
        throw new BadRequestException({
          error: 'OTP_EXPIRED',
          message: 'Kode OTP sudah kedaluwarsa. Minta kode baru.',
        });
      case 'locked':
        throw this.rateLimited(
          `Terlalu banyak percobaan salah. Coba lagi dalam ${Math.ceil(outcome.retryAfter / 60)} menit.`,
          outcome.retryAfter,
        );
      case 'wrong':
        throw new BadRequestException({
          error: 'OTP_INVALID',
          message: `Kode OTP salah. Sisa ${outcome.attemptsLeft} percobaan.`,
          attempts_left: outcome.attemptsLeft,
        });
      case 'member_missing':
        throw new NotFoundException({
          error: 'MEMBER_NOT_FOUND',
          message:
            'Nomor ini belum terdaftar sebagai member. Untuk demo, gunakan nomor Budi Santoso: 081274001122.',
        });
      case 'forbidden_role':
        throw new ForbiddenException({
          error: 'FORBIDDEN_ROLE',
          message: 'Akun ini bukan akun pelanggan.',
        });
      default:
        throw new Error('Status verifikasi OTP tidak dikenal.');
    }
  }

  private rateLimited(message: string, retryAfter: number): HttpException {
    return new HttpException(
      {
        error: 'OTP_RATE_LIMITED',
        message,
        retry_after_seconds: Math.max(1, retryAfter),
      },
      429,
    );
  }
}

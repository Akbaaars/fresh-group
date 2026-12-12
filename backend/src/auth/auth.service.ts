import { randomInt } from 'node:crypto';
import {
  ConflictException,
  HttpException,
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { DATABASE, type Database, type Queryable } from '../database/database.types.js';
import { AUTH_CONFIG, type AuthConfig } from './auth.config.js';
import {
  maskPhone,
  type CheckAccountInput,
  type LoginInput,
  type RegisterInput,
} from './auth.schema.js';
import type { UserRole } from './auth-user.js';
import { hashPassword, verifyPassword } from './password.js';
import { signAccessToken } from './tokens.js';

const MEMBER_CODE_PREFIX = 'FGJ-2026-';
const MAX_MEMBER_CODE_ATTEMPTS = 24;

const LOGIN_PHONE_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_PHONE_MAX_FAILURES = 10;
const LOGIN_IP_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_IP_MAX_FAILURES = 30;
const REGISTER_IP_WINDOW_MS = 60 * 60 * 1000;
const REGISTER_IP_MAX_ATTEMPTS = 20;
const CHECK_ACCOUNT_IP_WINDOW_MS = 10 * 60 * 1000;
const CHECK_ACCOUNT_IP_MAX_ATTEMPTS = 40;

interface UserAuthRow {
  id: string;
  full_name: string;
  member_code: string;
  phone_number: string;
  email: string;
  birth_date: Date | string | null;
  points_balance: number;
  role: string;
  assigned_branch_id: string | null;
  tier: string;
  fresh_star: number;
  stamp: number;
  member_since: Date | string;
  voucher_count: number;
  password_hash: string | null;
  failed_login_attempts: number | null;
  locked_until: Date | string | null;
}

export interface AuthMemberPayload {
  id: string;
  full_name: string;
  member_code: string;
  phone_number: string;
  phone_masked: string;
  email: string;
  birth_date: string;
  points_balance: number;
  role: UserRole;
  assigned_branch_id: string | null;
  tier: 'SILVER' | 'GOLD';
  fresh_star: number;
  stamp: number;
  member_since: string;
  voucher_count: number;
}

export interface AuthSessionResponse {
  access_token: string;
  token_type: 'Bearer';
  expires_in: number;
  member: AuthMemberPayload;
}

export interface CheckAccountResponse {
  exists: boolean;
  channel: 'phone' | 'member_code';
  normalizedIdentifier: string;
  maskedIdentifier: string;
}

function normalizeTier(raw: string): 'SILVER' | 'GOLD' {
  return raw.toUpperCase().includes('GOLD') ? 'GOLD' : 'SILVER';
}

function normalizeRole(raw: string): UserRole | null {
  if (raw === 'customer' || raw === 'branch_admin' || raw === 'hq_admin' || raw === 'courier') {
    return raw;
  }
  return null;
}

function pruneWindow(timestamps: number[], windowMs: number, now: number): number[] {
  const cutoff = now - windowMs;
  return timestamps.filter((ts) => ts > cutoff);
}

@Injectable()
export class AuthService {
  private readonly failedLoginsByPhone = new Map<string, number[]>();
  private readonly failedLoginsByIp = new Map<string, number[]>();
  private readonly registrationsByIp = new Map<string, number[]>();
  private readonly accountChecksByIp = new Map<string, number[]>();

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  async checkAccount(input: CheckAccountInput, requestIp: string): Promise<CheckAccountResponse> {
    this.assertNotRateLimited(
      this.accountChecksByIp,
      requestIp,
      CHECK_ACCOUNT_IP_MAX_ATTEMPTS,
      CHECK_ACCOUNT_IP_WINDOW_MS,
      'Terlalu banyak percobaan pemeriksaan akun. Coba lagi beberapa saat.',
    );
    this.recordAttempt(this.accountChecksByIp, requestIp, CHECK_ACCOUNT_IP_WINDOW_MS);

    const { channel, normalizedIdentifier, maskedIdentifier } = input.identifier;
    const query =
      channel === 'phone'
        ? 'SELECT 1 AS found FROM users WHERE phone_number = $1 LIMIT 1'
        : 'SELECT 1 AS found FROM users WHERE UPPER(member_code) = $1 LIMIT 1';
    const result = await this.db.query<{ found: number }>(query, [normalizedIdentifier]);

    return {
      exists: result.rows.length > 0,
      channel,
      normalizedIdentifier,
      maskedIdentifier,
    };
  }

  async register(input: RegisterInput, requestIp: string): Promise<AuthSessionResponse> {
    this.assertNotRateLimited(
      this.registrationsByIp,
      requestIp,
      REGISTER_IP_MAX_ATTEMPTS,
      REGISTER_IP_WINDOW_MS,
      'Terlalu banyak percobaan pendaftaran dari jaringan ini. Coba lagi beberapa saat.',
    );
    this.recordAttempt(this.registrationsByIp, requestIp, REGISTER_IP_WINDOW_MS);

    const passwordHash = hashPassword(input.password);

    const created = await this.db.withTransaction<UserAuthRow>(async (tx) => {
      const existing = await tx.query<{ id: string }>(
        'SELECT id FROM users WHERE phone_number = $1',
        [input.phoneNumber],
      );
      if (existing.rows[0]) {
        throw new ConflictException({
          error: 'PHONE_ALREADY_REGISTERED',
          message: 'Nomor WhatsApp sudah terdaftar, silakan masuk',
        });
      }

      for (let attempt = 0; attempt < MAX_MEMBER_CODE_ATTEMPTS; attempt += 1) {
        const suffix = randomInt(0, 10_000).toString().padStart(4, '0');
        const memberCode = `${MEMBER_CODE_PREFIX}${suffix}`;
        const inserted = await tx.query<{ id: string }>(
          `INSERT INTO users (
             phone_number, full_name, member_code, role, assigned_branch_id,
             points_balance, tier, fresh_star, stamp, member_since, email, birth_date
           )
           VALUES ($1, $2, $3, 'customer', NULL, 0, 'SILVER', 0, 0, CURRENT_DATE, '', NULL)
           ON CONFLICT DO NOTHING
           RETURNING id`,
          [input.phoneNumber, input.fullName, memberCode],
        );

        const createdId = inserted.rows[0]?.id;
        if (createdId) {
          await tx.query(
            `INSERT INTO user_credentials (user_id, password_hash)
             VALUES ($1, $2)`,
            [createdId, passwordHash],
          );
          const row = await this.findUserByPhone(tx, input.phoneNumber);
          if (row) return row;
        }

        const concurrentPhone = await tx.query<{ id: string }>(
          'SELECT id FROM users WHERE phone_number = $1',
          [input.phoneNumber],
        );
        if (concurrentPhone.rows[0]) {
          throw new ConflictException({
            error: 'PHONE_ALREADY_REGISTERED',
            message: 'Nomor WhatsApp sudah terdaftar, silakan masuk',
          });
        }
      }

      throw new ServiceUnavailableException({
        error: 'MEMBER_REGISTRATION_FAILED',
        message: 'Gagal membuat nomor member baru. Silakan coba kembali.',
      });
    });

    return this.buildSessionResponse(created);
  }

  async login(input: LoginInput, requestIp: string): Promise<AuthSessionResponse> {
    const identifierKey = (
      input.normalizedIdentifier ??
      input.identifier ??
      input.phoneNumber ??
      ''
    ).trim();
    const channel =
      input.channel ??
      (identifierKey.toUpperCase().startsWith('FG')
        ? ('member_code' as const)
        : ('phone' as const));

    this.assertNotRateLimited(
      this.failedLoginsByPhone,
      identifierKey,
      LOGIN_PHONE_MAX_FAILURES,
      LOGIN_PHONE_WINDOW_MS,
      'Terlalu banyak percobaan masuk yang gagal. Coba lagi dalam beberapa menit.',
    );
    this.assertNotRateLimited(
      this.failedLoginsByIp,
      requestIp,
      LOGIN_IP_MAX_FAILURES,
      LOGIN_IP_WINDOW_MS,
      'Terlalu banyak percobaan masuk dari jaringan ini. Coba lagi beberapa saat.',
    );

    const user =
      channel === 'member_code'
        ? await this.findUserByMemberCode(this.db, identifierKey.toUpperCase())
        : await this.findUserByPhone(this.db, identifierKey);
    if (user?.locked_until) {
      const lockedUntilMs = new Date(user.locked_until).getTime();
      if (Number.isFinite(lockedUntilMs) && lockedUntilMs > Date.now()) {
        const retryAfter = Math.max(1, Math.ceil((lockedUntilMs - Date.now()) / 1000));
        throw new HttpException(
          {
            error: 'AUTH_RATE_LIMITED',
            message: 'Terlalu banyak percobaan masuk yang gagal. Coba lagi dalam beberapa menit.',
            retry_after_seconds: retryAfter,
          },
          429,
        );
      }
    }

    const valid = verifyPassword(input.password, user?.password_hash);
    const role = user ? normalizeRole(user.role) : null;

    if (!user || !valid || !role) {
      this.recordAttempt(this.failedLoginsByPhone, identifierKey, LOGIN_PHONE_WINDOW_MS);
      this.recordAttempt(this.failedLoginsByIp, requestIp, LOGIN_IP_WINDOW_MS);
      if (user && user.password_hash) {
        const lockExpired =
          user.locked_until !== null && new Date(user.locked_until).getTime() <= Date.now();
        const previousAttempts = lockExpired ? 0 : (user.failed_login_attempts ?? 0);
        const nextAttempts = previousAttempts + 1;
        const lockUntil =
          nextAttempts >= LOGIN_PHONE_MAX_FAILURES
            ? new Date(Date.now() + LOGIN_PHONE_WINDOW_MS).toISOString()
            : null;
        await this.db.query(
          `UPDATE user_credentials
           SET failed_login_attempts = $2,
               locked_until = $3::timestamptz,
               updated_at = NOW()
           WHERE user_id = $1`,
          [user.id, nextAttempts, lockUntil],
        );
      }
      throw new UnauthorizedException({
        error: 'INVALID_CREDENTIALS',
        message: 'Nomor WhatsApp atau kata sandi salah',
      });
    }

    if ((role === 'branch_admin' || role === 'courier') && !user.assigned_branch_id) {
      throw new UnauthorizedException({
        error: 'INVALID_CREDENTIALS',
        message: 'Nomor WhatsApp atau kata sandi salah',
      });
    }

    this.failedLoginsByPhone.delete(identifierKey);
    this.failedLoginsByPhone.delete(user.phone_number);
    this.failedLoginsByPhone.delete(user.member_code.toUpperCase());
    await this.db.query(
      `UPDATE user_credentials
       SET failed_login_attempts = 0,
           locked_until = NULL,
           last_login_at = NOW(),
           updated_at = NOW()
       WHERE user_id = $1`,
      [user.id],
    );
    return this.buildSessionResponse(user);
  }

  /** Membersihkan penghitung percobaan in-memory (digunakan oleh pengujian). */
  resetRateLimits(): void {
    this.failedLoginsByPhone.clear();
    this.failedLoginsByIp.clear();
    this.registrationsByIp.clear();
    this.accountChecksByIp.clear();
  }

  private async findUserByPhone(db: Queryable, phone: string): Promise<UserAuthRow | null> {
    const result = await db.query<UserAuthRow>(
      `SELECT u.id, u.full_name, u.member_code, u.phone_number, u.email, u.birth_date,
              u.points_balance, u.role, u.assigned_branch_id, u.tier, u.fresh_star, u.stamp,
              u.member_since, uc.password_hash, uc.failed_login_attempts, uc.locked_until,
              (SELECT COUNT(*)::int FROM user_vouchers uv
               WHERE uv.user_id = u.id AND uv.status = 'available') AS voucher_count
       FROM users u
       LEFT JOIN user_credentials uc ON uc.user_id = u.id
       WHERE u.phone_number = $1`,
      [phone],
    );
    return result.rows[0] ?? null;
  }

  private async findUserByMemberCode(
    db: Queryable,
    memberCode: string,
  ): Promise<UserAuthRow | null> {
    const result = await db.query<UserAuthRow>(
      `SELECT u.id, u.full_name, u.member_code, u.phone_number, u.email, u.birth_date,
              u.points_balance, u.role, u.assigned_branch_id, u.tier, u.fresh_star, u.stamp,
              u.member_since, uc.password_hash, uc.failed_login_attempts, uc.locked_until,
              (SELECT COUNT(*)::int FROM user_vouchers uv
               WHERE uv.user_id = u.id AND uv.status = 'available') AS voucher_count
       FROM users u
       LEFT JOIN user_credentials uc ON uc.user_id = u.id
       WHERE UPPER(u.member_code) = $1`,
      [memberCode],
    );
    return result.rows[0] ?? null;
  }

  private buildSessionResponse(user: UserAuthRow): AuthSessionResponse {
    const role = normalizeRole(user.role) ?? 'customer';
    const assignedBranchId =
      role === 'branch_admin' || role === 'courier' ? user.assigned_branch_id : null;
    const token = signAccessToken(
      {
        sub: user.id,
        role,
        assigned_branch_id: assignedBranchId,
      },
      this.config.jwtSecret,
      this.config.jwtTtlHours,
    );

    return {
      access_token: token,
      token_type: 'Bearer',
      expires_in: this.config.jwtTtlHours * 3600,
      member: {
        id: user.id,
        full_name: user.full_name,
        member_code: user.member_code,
        phone_number: user.phone_number,
        phone_masked: maskPhone(user.phone_number),
        email: user.email ?? '',
        birth_date: user.birth_date ? new Date(user.birth_date).toISOString().slice(0, 10) : '',
        points_balance: user.points_balance,
        role,
        assigned_branch_id: assignedBranchId,
        tier: normalizeTier(user.tier),
        fresh_star: user.fresh_star,
        stamp: user.stamp,
        member_since: new Date(user.member_since).toISOString().slice(0, 10),
        voucher_count: user.voucher_count,
      },
    };
  }

  private assertNotRateLimited(
    store: Map<string, number[]>,
    key: string,
    maxAttempts: number,
    windowMs: number,
    message: string,
  ): void {
    const now = Date.now();
    const recent = pruneWindow(store.get(key) ?? [], windowMs, now);
    if (recent.length === 0) {
      store.delete(key);
      return;
    }
    store.set(key, recent);
    if (recent.length >= maxAttempts) {
      const oldest = recent[0] ?? now;
      const retryAfter = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      throw new HttpException(
        {
          error: 'AUTH_RATE_LIMITED',
          message,
          retry_after_seconds: retryAfter,
        },
        429,
      );
    }
  }

  private recordAttempt(store: Map<string, number[]>, key: string, windowMs: number): void {
    const now = Date.now();
    const recent = pruneWindow(store.get(key) ?? [], windowMs, now);
    recent.push(now);
    store.set(key, recent);
  }
}

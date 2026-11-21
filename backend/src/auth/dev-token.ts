import { Client } from 'pg';
import { env } from '../config/env.js';
import type { UserRole } from './auth-user.js';
import { signAccessToken } from './tokens.js';

interface UserRow {
  id: string;
  role: UserRole;
  assigned_branch_id: string | null;
  member_code: string;
  full_name: string;
}

async function main(): Promise<void> {
  const selector = process.argv[2] ?? 'FGJ-2026-8841';
  const client = new Client({
    connectionString: env.DATABASE_URL,
    ssl: env.DATABASE_SSL === 'true' ? { rejectUnauthorized: true } : undefined,
  });

  await client.connect();
  try {
    const result = await client.query<UserRow>(
      `SELECT id, role, assigned_branch_id, member_code, full_name
       FROM users
       WHERE member_code = $1 OR id::text = $1
       LIMIT 1`,
      [selector],
    );
    const user = result.rows[0];

    if (!user) {
      console.error(`Pengguna "${selector}" tidak ditemukan. Jalankan npm run db:seed dulu.`);
      process.exitCode = 1;
      return;
    }

    const token = signAccessToken(
      {
        sub: user.id,
        role: user.role,
        assigned_branch_id: user.assigned_branch_id,
      },
      env.JWT_SECRET,
      env.JWT_TTL_HOURS,
    );

    console.log(`Token dev untuk ${user.full_name} (${user.member_code}, ${user.role}):`);
    console.log(token);
    console.log(`Berlaku ${env.JWT_TTL_HOURS} jam. Jangan dibagikan atau dipakai di produksi.`);
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Gagal membuat token: ${message}`);
  process.exitCode = 1;
});

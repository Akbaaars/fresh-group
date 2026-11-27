import { runMigrations } from './migrations.js';

runMigrations((message) => console.log(message)).catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Migrasi gagal: ${message}`);
  process.exitCode = 1;
});

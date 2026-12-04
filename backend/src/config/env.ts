import { type BackendEnv, validateBackendEnv } from './env-schema.js';

const result = validateBackendEnv();
if (!result.ok) {
  throw new Error(`Konfigurasi environment backend tidak valid. ${result.details}`);
}

export type { BackendEnv };
export const env = result.data;

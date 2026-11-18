import { join } from 'node:path';

import { config as loadEnv } from 'dotenv';

/**
 * Points the app at the e2e database: DATABASE_URL := DATABASE_URL_TEST.
 * Refuses to run against a database whose name does not end with `_test`.
 */
export function useTestDatabase(): string {
  loadEnv({ path: join(__dirname, '..', '..', '.env') });
  const url = process.env.DATABASE_URL_TEST;
  if (!url) throw new Error('DATABASE_URL_TEST is not set (see apps/api/.env.example)');

  const dbName = new URL(url).pathname.replace(/^\//, '');
  if (!dbName.endsWith('_test')) {
    throw new Error(`Refusing to run e2e tests against "${dbName}": name must end with _test`);
  }
  process.env.DATABASE_URL = url;
  process.env.NODE_ENV = 'test';
  return url;
}

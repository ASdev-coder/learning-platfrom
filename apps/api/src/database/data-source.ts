import 'reflect-metadata';

import { join } from 'node:path';

import { config as loadEnv } from 'dotenv';
import { DataSource, type DataSourceOptions } from 'typeorm';

import { ENTITIES } from './entities';
import { SnakeNamingStrategy } from './snake-naming.strategy';

// apps/api/.env, resolved from src/database or dist/database. Existing env vars win (CI).
loadEnv({ path: join(__dirname, '..', '..', '.env') });

/**
 * Single source of TypeORM options for NestJS (TypeOrmModule), the TypeORM CLI, seed and e2e.
 * The schema changes only through migrations: `synchronize` is always off.
 */
export function buildDataSourceOptions(url = process.env.DATABASE_URL): DataSourceOptions {
  return {
    type: 'postgres',
    url,
    entities: ENTITIES,
    migrations: [join(__dirname, 'migrations', '*.{ts,js}')],
    migrationsTableName: 'migrations',
    namingStrategy: new SnakeNamingStrategy(),
    // gen_random_uuid() is built into PostgreSQL 13+, so no extension has to be installed.
    uuidExtension: 'pgcrypto',
    installExtensions: false,
    synchronize: false,
    migrationsRun: false,
    logging: ['error', 'warn', 'migration'],
  };
}

/**
 * Used by the TypeORM CLI (`pnpm migration:run`, `pnpm migration:generate`) and the seed.
 * The CLI requires exactly one exported DataSource instance, so it is the default export only.
 */
const AppDataSource = new DataSource(buildDataSourceOptions());

export default AppDataSource;

import 'reflect-metadata';

import { DataSource } from 'typeorm';

import { buildDataSourceOptions } from '../src/database/data-source';
import { useTestDatabase } from './utils/env';

/** Fresh schema for every e2e run: drop everything in learn_test, then apply the migrations. */
export default async function globalSetup(): Promise<void> {
  const url = useTestDatabase();
  const dataSource = new DataSource({ ...buildDataSourceOptions(url), logging: ['error'] });
  await dataSource.initialize();
  try {
    await dataSource.dropDatabase();
    await dataSource.runMigrations({ transaction: 'all' });
  } finally {
    await dataSource.destroy();
  }
}

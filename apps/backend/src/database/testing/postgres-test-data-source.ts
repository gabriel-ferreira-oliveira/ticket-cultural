import type { DataSourceOptions, EntityTarget, ObjectLiteral } from 'typeorm';
import { DataSource } from 'typeorm';
import { postgresDataSourceOptions } from '../postgres-data-source';

export function postgresTestOptions(
  entities?: EntityTarget<ObjectLiteral>[],
  overrides: Partial<DataSourceOptions> = {},
): DataSourceOptions {
  const database = process.env.DB_NAME_TEST ?? 'ticket_cultural_test';
  if (!database.includes('test')) {
    throw new Error(
      `Banco de teste inválido: "${database}". Use um banco com "test" no nome.`,
    );
  }

  return {
    ...postgresDataSourceOptions,
    database,
    entities: entities ?? postgresDataSourceOptions.entities,
    synchronize: true,
    dropSchema: true,
    migrationsRun: false,
    ...overrides,
  } as DataSourceOptions;
}

export function createPostgresTestDataSource(
  entities?: EntityTarget<ObjectLiteral>[],
  overrides: Partial<DataSourceOptions> = {},
): DataSource {
  return new DataSource(postgresTestOptions(entities, overrides));
}

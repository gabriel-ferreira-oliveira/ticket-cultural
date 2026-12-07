import { DataSource } from 'typeorm';
import { postgresTestOptions } from '../../../database/testing/postgres-test-data-source';
import { TypeOrmAccessLogAdapter } from './typeorm-access-log.adapter';
import { DashboardAccessLog } from '../entities/dashboard-access-log.entity';

describe('TypeOrmAccessLogAdapter', () => {
  let dataSource: DataSource;
  let adapter: TypeOrmAccessLogAdapter;

  beforeEach(async () => {
    dataSource = new DataSource(postgresTestOptions([DashboardAccessLog]));
    await dataSource.initialize();
    adapter = new TypeOrmAccessLogAdapter(
      dataSource.getRepository(DashboardAccessLog),
    );
  });

  afterEach(async () => {
    await dataSource.destroy();
  });

  it('grava uma entrada com filtros e sem dado pessoal', async () => {
    const occurredAt = new Date('2026-11-30T15:00:00Z');
    await adapter.record({
      userId: 1,
      action: 'VIEW',
      outcome: 'SUCCESS',
      parameters: { preset: 'SIX_MONTHS' },
      correlationId: 'corr-1',
      occurredAt,
    });
    const entries = await dataSource.getRepository(DashboardAccessLog).find();
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      userId: 1,
      action: 'VIEW',
      outcome: 'SUCCESS',
      parameters: { preset: 'SIX_MONTHS' },
      correlationId: 'corr-1',
    });
    expect(entries[0].occurredAt.toISOString()).toBe(occurredAt.toISOString());
  });
});

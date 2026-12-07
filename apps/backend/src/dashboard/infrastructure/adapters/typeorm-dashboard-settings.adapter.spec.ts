import { DataSource } from 'typeorm';
import { TypeOrmDashboardSettingsAdapter } from './typeorm-dashboard-settings.adapter';
import { DashboardSettings } from '../entities/dashboard-settings.entity';

describe('TypeOrmDashboardSettingsAdapter', () => {
  let dataSource: DataSource;
  let adapter: TypeOrmDashboardSettingsAdapter;

  beforeEach(async () => {
    dataSource = new DataSource({
      type: 'sqlite',
      database: ':memory:',
      entities: [DashboardSettings],
      synchronize: true,
    });
    await dataSource.initialize();
    adapter = new TypeOrmDashboardSettingsAdapter(
      dataSource.getRepository(DashboardSettings),
    );
  });

  afterEach(async () => {
    await dataSource.destroy();
  });

  it('cria a linha única com os valores padrão', async () => {
    const settings = await adapter.get();
    expect(settings).toMatchObject({
      defaultPeriodPreset: 'SIX_MONTHS',
      retention: { value: 12, unit: 'MONTH' },
      version: 1,
    });
    await expect(adapter.get()).resolves.toMatchObject({ version: 1 });
    expect(await dataSource.getRepository(DashboardSettings).count()).toBe(1);
  });

  it('atualiza período e janela com incremento de versão', async () => {
    await adapter.get();
    const result = await adapter.update({
      defaultPeriodPreset: 'ONE_MONTH',
      windowValue: 6,
      windowUnit: 'MONTH',
      expectedVersion: 1,
      updatedBy: 'user-1',
    });
    expect(result).toMatchObject({
      ok: true,
      settings: {
        defaultPeriodPreset: 'ONE_MONTH',
        retention: { value: 6, unit: 'MONTH' },
        version: 2,
      },
    });
  });

  it('recusa versão desatualizada e devolve o valor atual', async () => {
    await adapter.get();
    await adapter.update({
      defaultPeriodPreset: 'ONE_YEAR',
      windowValue: 12,
      windowUnit: 'MONTH',
      expectedVersion: 1,
      updatedBy: 'user-1',
    });
    const result = await adapter.update({
      defaultPeriodPreset: 'ONE_MONTH',
      windowValue: 3,
      windowUnit: 'MONTH',
      expectedVersion: 1,
      updatedBy: 'user-2',
    });
    expect(result).toMatchObject({
      ok: false,
      current: { defaultPeriodPreset: 'ONE_YEAR', version: 2 },
    });
  });
});

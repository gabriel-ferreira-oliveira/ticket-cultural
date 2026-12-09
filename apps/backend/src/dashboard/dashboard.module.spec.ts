import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { postgresTestOptions } from '../database/testing/postgres-test-data-source';
import { DashboardModule } from './dashboard.module';
import { DashboardController } from './infrastructure/http/dashboard.controller';
import { DASHBOARD_DATA_PORT } from './application/ports';
import { GetDashboardOverviewUseCase } from './application/use-cases/get-dashboard-overview.use-case';
import { TypeOrmDashboardDataAdapter } from './infrastructure/adapters/typeorm-dashboard-data.adapter';
import { DashboardSettings } from './infrastructure/entities/dashboard-settings.entity';
import { DashboardAccessLog } from './infrastructure/entities/dashboard-access-log.entity';

describe('DashboardModule', () => {
  let moduleRef: TestingModule;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot(
          postgresTestOptions([DashboardSettings, DashboardAccessLog]),
        ),
        DashboardModule,
      ],
    }).compile();
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  it('resolve o controller, os casos de uso e o adapter SQL real', () => {
    expect(moduleRef.get(DashboardController)).toBeDefined();
    expect(moduleRef.get(GetDashboardOverviewUseCase)).toBeDefined();
    expect(moduleRef.get(DASHBOARD_DATA_PORT)).toBeInstanceOf(
      TypeOrmDashboardDataAdapter,
    );
  });
});

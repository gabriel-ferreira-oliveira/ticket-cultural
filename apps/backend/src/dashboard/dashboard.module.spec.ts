import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { postgresTestOptions } from '../database/testing/postgres-test-data-source';
import { DashboardModule } from './dashboard.module';
import { DashboardController } from './infrastructure/http/dashboard.controller';
import { GetDashboardOverviewUseCase } from './application/use-cases/get-dashboard-overview.use-case';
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

  it('resolve o controller e os casos de uso', () => {
    expect(moduleRef.get(DashboardController)).toBeDefined();
    expect(moduleRef.get(GetDashboardOverviewUseCase)).toBeDefined();
  });
});

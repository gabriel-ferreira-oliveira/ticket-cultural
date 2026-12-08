import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PermissionsModule } from '../auth/permissions/permissions.module';
import { registerDashboardRoles } from './dashboard.roles';
import { CompareUseCase } from './application/use-cases/compare.use-case';
import { GenerateReportUseCase } from './application/use-cases/generate-report.use-case';
import { GetAccessibilityUseCase } from './application/use-cases/get-accessibility.use-case';
import { GetDashboardFiltersUseCase } from './application/use-cases/get-dashboard-filters.use-case';
import { GetDashboardOverviewUseCase } from './application/use-cases/get-dashboard-overview.use-case';
import { GetDashboardSettingsUseCase } from './application/use-cases/get-dashboard-settings.use-case';
import { GetEventDetailUseCase } from './application/use-cases/get-event-detail.use-case';
import { GetProfileUseCase } from './application/use-cases/get-profile.use-case';
import { GetRetentionUseCase } from './application/use-cases/get-retention.use-case';
import { ListEventsUseCase } from './application/use-cases/list-events.use-case';
import { UpdateDashboardSettingsUseCase } from './application/use-cases/update-dashboard-settings.use-case';
import {
  CLOCK_PORT,
  DASHBOARD_ACCESS_LOG_PORT,
  DASHBOARD_DATA_PORT,
  DASHBOARD_SETTINGS_PORT,
  REPORT_GENERATOR_PORT,
  type ClockPort,
  type DashboardAccessLogPort,
  type DashboardDataPort,
  type DashboardSettingsPort,
  type ReportGeneratorPort,
} from './application/ports';
import { DemoDashboardDataAdapter } from './infrastructure/adapters/demo-dashboard-data.adapter';
import { SystemClockAdapter } from './infrastructure/adapters/system-clock.adapter';
import { TemplateReportGeneratorAdapter } from './infrastructure/adapters/template-report-generator.adapter';
import { TypeOrmAccessLogAdapter } from './infrastructure/adapters/typeorm-access-log.adapter';
import { TypeOrmDashboardSettingsAdapter } from './infrastructure/adapters/typeorm-dashboard-settings.adapter';
import { DashboardAccessLog } from './infrastructure/entities/dashboard-access-log.entity';
import { DashboardSettings } from './infrastructure/entities/dashboard-settings.entity';
import { DashboardController } from './infrastructure/http/dashboard.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([DashboardSettings, DashboardAccessLog]),
    PermissionsModule,
  ],
  controllers: [DashboardController],
  providers: [
    {
      provide: CLOCK_PORT,
      useClass: SystemClockAdapter,
    },
    {
      provide: DASHBOARD_DATA_PORT,
      useFactory: (clock: ClockPort): DashboardDataPort => {
        if (
          process.env.NODE_ENV === 'production' &&
          process.env.DASHBOARD_ALLOW_DEMO_DATA !== 'true'
        ) {
          throw new Error(
            'O painel está com dados de demonstração. Defina DASHBOARD_ALLOW_DEMO_DATA=true ou implemente o adapter SQL.',
          );
        }
        return new DemoDashboardDataAdapter(clock);
      },
      inject: [CLOCK_PORT],
    },
    {
      provide: DASHBOARD_SETTINGS_PORT,
      useClass: TypeOrmDashboardSettingsAdapter,
    },
    {
      provide: DASHBOARD_ACCESS_LOG_PORT,
      useClass: TypeOrmAccessLogAdapter,
    },
    {
      provide: REPORT_GENERATOR_PORT,
      useClass: TemplateReportGeneratorAdapter,
    },
    {
      provide: GetDashboardOverviewUseCase,
      useFactory: (
        data: DashboardDataPort,
        settings: DashboardSettingsPort,
        accessLog: DashboardAccessLogPort,
        clock: ClockPort,
      ) =>
        new GetDashboardOverviewUseCase({
          data,
          settings,
          accessLog,
          clock,
        }),
      inject: [
        DASHBOARD_DATA_PORT,
        DASHBOARD_SETTINGS_PORT,
        DASHBOARD_ACCESS_LOG_PORT,
        CLOCK_PORT,
      ],
    },
    {
      provide: GetDashboardFiltersUseCase,
      useFactory: (
        data: DashboardDataPort,
        accessLog: DashboardAccessLogPort,
        clock: ClockPort,
      ) => new GetDashboardFiltersUseCase({ data, accessLog, clock }),
      inject: [DASHBOARD_DATA_PORT, DASHBOARD_ACCESS_LOG_PORT, CLOCK_PORT],
    },
    {
      provide: GetProfileUseCase,
      useFactory: (
        data: DashboardDataPort,
        accessLog: DashboardAccessLogPort,
        clock: ClockPort,
      ) => new GetProfileUseCase({ data, accessLog, clock }),
      inject: [DASHBOARD_DATA_PORT, DASHBOARD_ACCESS_LOG_PORT, CLOCK_PORT],
    },
    {
      provide: GetAccessibilityUseCase,
      useFactory: (
        data: DashboardDataPort,
        accessLog: DashboardAccessLogPort,
        clock: ClockPort,
      ) => new GetAccessibilityUseCase({ data, accessLog, clock }),
      inject: [DASHBOARD_DATA_PORT, DASHBOARD_ACCESS_LOG_PORT, CLOCK_PORT],
    },
    {
      provide: GetRetentionUseCase,
      useFactory: (
        data: DashboardDataPort,
        settings: DashboardSettingsPort,
        accessLog: DashboardAccessLogPort,
        clock: ClockPort,
      ) => new GetRetentionUseCase({ data, settings, accessLog, clock }),
      inject: [
        DASHBOARD_DATA_PORT,
        DASHBOARD_SETTINGS_PORT,
        DASHBOARD_ACCESS_LOG_PORT,
        CLOCK_PORT,
      ],
    },
    {
      provide: ListEventsUseCase,
      useFactory: (
        data: DashboardDataPort,
        accessLog: DashboardAccessLogPort,
        clock: ClockPort,
      ) => new ListEventsUseCase({ data, accessLog, clock }),
      inject: [DASHBOARD_DATA_PORT, DASHBOARD_ACCESS_LOG_PORT, CLOCK_PORT],
    },
    {
      provide: GetEventDetailUseCase,
      useFactory: (
        data: DashboardDataPort,
        accessLog: DashboardAccessLogPort,
        clock: ClockPort,
      ) => new GetEventDetailUseCase({ data, accessLog, clock }),
      inject: [DASHBOARD_DATA_PORT, DASHBOARD_ACCESS_LOG_PORT, CLOCK_PORT],
    },
    {
      provide: CompareUseCase,
      useFactory: (
        data: DashboardDataPort,
        accessLog: DashboardAccessLogPort,
        clock: ClockPort,
      ) => new CompareUseCase({ data, accessLog, clock }),
      inject: [DASHBOARD_DATA_PORT, DASHBOARD_ACCESS_LOG_PORT, CLOCK_PORT],
    },
    {
      provide: GenerateReportUseCase,
      useFactory: (
        data: DashboardDataPort,
        settings: DashboardSettingsPort,
        reportGenerator: ReportGeneratorPort,
        accessLog: DashboardAccessLogPort,
        clock: ClockPort,
      ) =>
        new GenerateReportUseCase({
          data,
          settings,
          reportGenerator,
          accessLog,
          clock,
        }),
      inject: [
        DASHBOARD_DATA_PORT,
        DASHBOARD_SETTINGS_PORT,
        REPORT_GENERATOR_PORT,
        DASHBOARD_ACCESS_LOG_PORT,
        CLOCK_PORT,
      ],
    },
    {
      provide: GetDashboardSettingsUseCase,
      useFactory: (
        settings: DashboardSettingsPort,
        accessLog: DashboardAccessLogPort,
        clock: ClockPort,
      ) => new GetDashboardSettingsUseCase({ settings, accessLog, clock }),
      inject: [DASHBOARD_SETTINGS_PORT, DASHBOARD_ACCESS_LOG_PORT, CLOCK_PORT],
    },
    {
      provide: UpdateDashboardSettingsUseCase,
      useFactory: (
        settings: DashboardSettingsPort,
        accessLog: DashboardAccessLogPort,
        clock: ClockPort,
      ) => new UpdateDashboardSettingsUseCase({ settings, accessLog, clock }),
      inject: [DASHBOARD_SETTINGS_PORT, DASHBOARD_ACCESS_LOG_PORT, CLOCK_PORT],
    },
  ],
})
export class DashboardModule {
  constructor() {
    registerDashboardRoles();
  }
}

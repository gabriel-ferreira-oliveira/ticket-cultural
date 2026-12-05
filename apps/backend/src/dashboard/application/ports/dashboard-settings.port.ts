import type {
  DashboardSettingsDto,
  PeriodPreset,
  RetentionUnit,
} from '@repo/utils';

export interface UpdateDashboardSettingsCommand {
  defaultPeriodPreset: Exclude<PeriodPreset, 'CUSTOM'>;
  windowValue: number;
  windowUnit: RetentionUnit;
  expectedVersion: number;
  updatedBy: string;
}

export type UpdateDashboardSettingsResult =
  | { ok: true; settings: DashboardSettingsDto }
  | { ok: false; current: DashboardSettingsDto };

export interface DashboardSettingsPort {
  get(): Promise<DashboardSettingsDto>;
  update(
    command: UpdateDashboardSettingsCommand,
  ): Promise<UpdateDashboardSettingsResult>;
}

export const DASHBOARD_SETTINGS_PORT = Symbol('DASHBOARD_SETTINGS_PORT');

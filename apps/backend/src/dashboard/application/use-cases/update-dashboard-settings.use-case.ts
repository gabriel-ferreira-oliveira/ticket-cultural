import {
  DASHBOARD_PERMISSIONS,
  MAX_RETENTION_DAYS,
  type DashboardSettingsDto,
  type RetentionUnit,
  type UpdateDashboardSettingsDto,
} from '@repo/utils';
import { InvalidRetentionWindowError } from '../../domain/errors';
import { authorize, withAudit, type Actor, type AuditDeps } from '../audit';
import { dashboardException, mapDomainError } from '../dashboard-errors';
import type { DashboardSettingsPort } from '../ports/dashboard-settings.port';

export interface UpdateDashboardSettingsInput {
  actor: Actor;
  settings: UpdateDashboardSettingsDto;
}

const ALLOWED_DEFAULT_PRESETS = new Set([
  'ONE_MONTH',
  'TWO_MONTHS',
  'SIX_MONTHS',
  'ONE_YEAR',
]);

function approximateDays(value: number, unit: RetentionUnit): number {
  if (unit === 'DAY') {
    return value;
  }
  return unit === 'MONTH' ? value * 31 : value * 366;
}

export class UpdateDashboardSettingsUseCase {
  constructor(
    private readonly deps: AuditDeps & { settings: DashboardSettingsPort },
  ) {}

  async execute(
    input: UpdateDashboardSettingsInput,
  ): Promise<DashboardSettingsDto> {
    const parameters = {
      defaultPeriodPreset: input.settings.defaultPeriodPreset,
      retention: input.settings.retention,
    };
    await authorize(
      this.deps,
      input.actor,
      DASHBOARD_PERMISSIONS.SETTINGS,
      'SETTINGS_UPDATE',
      parameters,
    );

    return withAudit(
      this.deps,
      input.actor,
      'SETTINGS_UPDATE',
      parameters,
      'DASHBOARD_DATA_LOAD_FAILED',
      async () => {
        try {
          if (
            !ALLOWED_DEFAULT_PRESETS.has(input.settings.defaultPeriodPreset)
          ) {
            throw dashboardException('DASHBOARD_INVALID_PERIOD', {
              message: 'Período padrão inválido',
              field: 'defaultPeriodPreset',
            });
          }
          const { value, unit } = input.settings.retention;
          if (
            !Number.isInteger(value) ||
            value < 1 ||
            approximateDays(value, unit) > MAX_RETENTION_DAYS
          ) {
            throw new InvalidRetentionWindowError();
          }
          const result = await this.deps.settings.update({
            defaultPeriodPreset: input.settings.defaultPeriodPreset,
            windowValue: value,
            windowUnit: unit,
            expectedVersion: input.settings.version,
            updatedBy: input.actor.userId,
          });
          if (!result.ok) {
            throw dashboardException('DASHBOARD_SETTINGS_CONFLICT', {
              details: [
                {
                  field: 'currentVersion',
                  message: String(result.current.version),
                },
              ],
            });
          }
          return result.settings;
        } catch (error) {
          mapDomainError(error);
        }
      },
    );
  }
}

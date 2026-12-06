import { DASHBOARD_PERMISSIONS, type DashboardSettingsDto } from '@repo/utils';
import { authorize, withAudit, type Actor, type AuditDeps } from '../audit';
import type { DashboardSettingsPort } from '../ports/dashboard-settings.port';

export interface GetDashboardSettingsInput {
  actor: Actor;
}

export class GetDashboardSettingsUseCase {
  constructor(
    private readonly deps: AuditDeps & { settings: DashboardSettingsPort },
  ) {}

  async execute(
    input: GetDashboardSettingsInput,
  ): Promise<DashboardSettingsDto> {
    await authorize(
      this.deps,
      input.actor,
      DASHBOARD_PERMISSIONS.READ,
      'VIEW',
      {},
    );

    return withAudit(
      this.deps,
      input.actor,
      'VIEW',
      {},
      'DASHBOARD_DATA_LOAD_FAILED',
      () => this.deps.settings.get(),
    );
  }
}

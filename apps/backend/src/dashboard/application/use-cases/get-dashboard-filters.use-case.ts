import {
  DASHBOARD_PERMISSIONS,
  type DashboardFilterOptions,
} from '@repo/utils';
import { addMonthsClamped, DateRange } from '../../domain/date-range';
import { authorize, withAudit, type Actor, type AuditDeps } from '../audit';
import { mapDomainError } from '../dashboard-errors';
import type { DashboardDataPort } from '../ports/dashboard-data.port';

export interface GetDashboardFiltersInput {
  actor: Actor;
}

export class GetDashboardFiltersUseCase {
  constructor(private readonly deps: AuditDeps & { data: DashboardDataPort }) {}

  async execute(
    input: GetDashboardFiltersInput,
  ): Promise<DashboardFilterOptions> {
    await authorize(
      this.deps,
      input.actor,
      DASHBOARD_PERMISSIONS.READ,
      'FILTER',
      {},
    );

    return withAudit(
      this.deps,
      input.actor,
      'FILTER',
      {},
      'DASHBOARD_DATA_LOAD_FAILED',
      async () => {
        try {
          const today = this.deps.clock.todayLocal();
          const range = DateRange.of(
            addMonthsClamped(today, -12),
            addMonthsClamped(today, 12),
          );
          const snapshot = await this.deps.data.loadSnapshot({
            range: range.toIso(),
          });
          const categories = new Map<string, string>();
          for (const event of snapshot.events) {
            categories.set(event.categoryId, event.categoryName);
          }
          const neighborhoods = [
            ...new Set(
              snapshot.attendances
                .map((attendance) => attendance.neighborhood)
                .filter((value): value is string => value !== null),
            ),
          ].sort((a, b) => a.localeCompare(b));
          const postalCodes = [
            ...new Set(
              snapshot.attendances
                .map((attendance) => attendance.postalCode)
                .filter((value): value is string => value !== null),
            ),
          ].sort((a, b) => a.localeCompare(b));
          return {
            categories: [...categories.entries()]
              .map(([id, name]) => ({ id, name }))
              .sort((a, b) => a.name.localeCompare(b.name)),
            neighborhoods,
            postalCodes,
          };
        } catch (error) {
          mapDomainError(error);
        }
      },
    );
  }
}

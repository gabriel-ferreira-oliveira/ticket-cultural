import {
  DASHBOARD_PERMISSIONS,
  type DashboardFilter,
  type DashboardOverview,
} from '@repo/utils';
import { DateRange } from '../../domain/date-range';
import { buildOverview, buildTrend } from '../../domain/overview-builder';
import { isPartial } from '../../domain/occupancy';
import { NoPriorYearDataError } from '../../domain/errors';
import { authorize, withAudit, type Actor, type AuditDeps } from '../audit';
import { mapDomainError } from '../dashboard-errors';
import type { DashboardDataPort } from '../ports/dashboard-data.port';
import type { DashboardSettingsPort } from '../ports/dashboard-settings.port';

export interface GetDashboardOverviewInput {
  actor: Actor;
  filter: DashboardFilter;
  trigger: 'OPEN' | 'REFRESH';
  comparePreviousYear: boolean;
}

export class GetDashboardOverviewUseCase {
  constructor(
    private readonly deps: AuditDeps & {
      data: DashboardDataPort;
      settings: DashboardSettingsPort;
    },
  ) {}

  async execute(input: GetDashboardOverviewInput): Promise<DashboardOverview> {
    const action = input.trigger === 'REFRESH' ? 'REFRESH' : 'VIEW';
    const parameters = {
      ...input.filter,
      comparePreviousYear: input.comparePreviousYear,
    };
    await authorize(
      this.deps,
      input.actor,
      DASHBOARD_PERMISSIONS.READ,
      action,
      parameters,
    );

    return withAudit(
      this.deps,
      input.actor,
      action,
      parameters,
      'DASHBOARD_DATA_LOAD_FAILED',
      async () => {
        try {
          const now = this.deps.clock.now();
          const range = DateRange.fromFilter(
            input.filter,
            this.deps.clock.todayLocal(),
          );
          const [settings, snapshot] = await Promise.all([
            this.deps.settings.get(),
            this.deps.data.loadSnapshot({
              range: range.toIso(),
              categoryIds: input.filter.categoryIds,
            }),
          ]);
          const overview = buildOverview({
            snapshot,
            filter: input.filter,
            window: settings.retention,
            now,
            granularity: input.filter.preset === 'ONE_MONTH' ? 'WEEK' : 'MONTH',
            range: range.toIso(),
          });

          if (input.comparePreviousYear) {
            const previousRange = range.shiftYears(-1);
            const previousSnapshot = await this.deps.data.loadSnapshot({
              range: previousRange.toIso(),
              categoryIds: input.filter.categoryIds,
            });
            const previousEligible = previousSnapshot.events.filter(
              (event) => !isPartial(event, now),
            );
            if (previousEligible.length === 0) {
              throw new NoPriorYearDataError();
            }
            overview.previousYearTrend = buildTrend(
              previousEligible,
              input.filter.preset === 'ONE_MONTH' ? 'WEEK' : 'MONTH',
            );
          }

          return overview;
        } catch (error) {
          mapDomainError(error);
        }
      },
    );
  }
}

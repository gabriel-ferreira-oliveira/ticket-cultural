import {
  DASHBOARD_PERMISSIONS,
  type DashboardFilter,
  type RetentionIndicator,
} from '@repo/utils';
import { DateRange } from '../../domain/date-range';
import {
  buildRetentionIndicator,
  filterAudience,
} from '../../domain/indicators';
import { isPartial } from '../../domain/occupancy';
import { authorize, withAudit, type Actor, type AuditDeps } from '../audit';
import { mapDomainError } from '../dashboard-errors';
import type { DashboardDataPort } from '../ports/dashboard-data.port';
import type { DashboardSettingsPort } from '../ports/dashboard-settings.port';

export interface GetRetentionInput {
  actor: Actor;
  filter: DashboardFilter;
}

export class GetRetentionUseCase {
  constructor(
    private readonly deps: AuditDeps & {
      data: DashboardDataPort;
      settings: DashboardSettingsPort;
    },
  ) {}

  async execute(input: GetRetentionInput): Promise<RetentionIndicator> {
    await authorize(
      this.deps,
      input.actor,
      DASHBOARD_PERMISSIONS.READ,
      'VIEW',
      { ...input.filter },
    );

    return withAudit(
      this.deps,
      input.actor,
      'VIEW',
      { ...input.filter },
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
          const eligibleIds = new Set(
            snapshot.events
              .filter((event) => !isPartial(event, now))
              .map((event) => event.id),
          );
          const audience = filterAudience(
            snapshot.attendances,
            input.filter,
          ).filter((attendance) => eligibleIds.has(attendance.eventId));
          const personIds = new Set(
            audience.map((attendance) => attendance.attendeeId),
          );
          return buildRetentionIndicator(
            audience,
            snapshot.retentionHistory.filter(
              (fact) =>
                personIds.has(fact.personId) &&
                fact.eventStartsAt.getTime() <= now.getTime(),
            ),
            settings.retention,
          );
        } catch (error) {
          mapDomainError(error);
        }
      },
    );
  }
}

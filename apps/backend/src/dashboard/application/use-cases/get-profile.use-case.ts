import {
  DASHBOARD_PERMISSIONS,
  type DashboardFilter,
  type DashboardProfile,
} from '@repo/utils';
import { DateRange } from '../../domain/date-range';
import {
  buildAgeDistribution,
  buildLocationDistribution,
  filterAudience,
} from '../../domain/indicators';
import { eligibleEventIds } from '../../domain/occupancy';
import { authorize, withAudit, type Actor, type AuditDeps } from '../audit';
import { mapDomainError } from '../dashboard-errors';
import type { DashboardDataPort } from '../ports/dashboard-data.port';

export interface GetProfileInput {
  actor: Actor;
  filter: DashboardFilter;
}

export class GetProfileUseCase {
  constructor(private readonly deps: AuditDeps & { data: DashboardDataPort }) {}

  async execute(input: GetProfileInput): Promise<DashboardProfile> {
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
          const range = DateRange.fromFilter(
            input.filter,
            this.deps.clock.todayLocal(),
          );
          const snapshot = await this.deps.data.loadSnapshot({
            range: range.toIso(),
            categoryIds: input.filter.categoryIds,
          });
          const eligibleIds = eligibleEventIds(
            snapshot.events,
            this.deps.clock.now(),
          );
          const audience = filterAudience(
            snapshot.attendances,
            input.filter,
          ).filter((attendance) => eligibleIds.has(attendance.eventId));
          return {
            ageDistribution: buildAgeDistribution(audience),
            locationDistribution: buildLocationDistribution(audience),
          };
        } catch (error) {
          mapDomainError(error);
        }
      },
    );
  }
}

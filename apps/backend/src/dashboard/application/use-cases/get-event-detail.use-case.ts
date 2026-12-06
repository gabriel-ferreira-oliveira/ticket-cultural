import {
  DASHBOARD_PERMISSIONS,
  type DashboardFilter,
  type EventDetail,
} from '@repo/utils';
import { addMonthsClamped, DateRange } from '../../domain/date-range';
import { EventNotFoundError } from '../../domain/errors';
import { buildEventDetail, filterAudience } from '../../domain/indicators';
import { authorize, withAudit, type Actor, type AuditDeps } from '../audit';
import { mapDomainError } from '../dashboard-errors';
import type { DashboardDataPort } from '../ports/dashboard-data.port';

export interface GetEventDetailInput {
  actor: Actor;
  eventId: string;
  filter: DashboardFilter;
}

export class GetEventDetailUseCase {
  constructor(private readonly deps: AuditDeps & { data: DashboardDataPort }) {}

  async execute(input: GetEventDetailInput): Promise<EventDetail> {
    const parameters = { ...input.filter, eventId: input.eventId };
    await authorize(
      this.deps,
      input.actor,
      DASHBOARD_PERMISSIONS.READ,
      'EVENT_DETAIL',
      parameters,
    );

    return withAudit(
      this.deps,
      input.actor,
      'EVENT_DETAIL',
      parameters,
      'DASHBOARD_DATA_LOAD_FAILED',
      async () => {
        try {
          const now = this.deps.clock.now();
          const range = DateRange.fromFilter(
            input.filter,
            this.deps.clock.todayLocal(),
          );
          let snapshot = await this.deps.data.loadSnapshot({
            range: range.toIso(),
            categoryIds: input.filter.categoryIds,
          });
          let event = snapshot.events.find((item) => item.id === input.eventId);
          if (!event) {
            const fallback = DateRange.of(
              addMonthsClamped(this.deps.clock.todayLocal(), -24),
              addMonthsClamped(this.deps.clock.todayLocal(), 12),
            );
            snapshot = await this.deps.data.loadSnapshot({
              range: fallback.toIso(),
            });
            event = snapshot.events.find((item) => item.id === input.eventId);
          }
          if (!event) {
            throw new EventNotFoundError();
          }
          const audience = filterAudience(
            snapshot.attendances,
            input.filter,
          ).filter((attendance) => attendance.eventId === event.id);
          return buildEventDetail(event, audience, now);
        } catch (error) {
          mapDomainError(error);
        }
      },
    );
  }
}

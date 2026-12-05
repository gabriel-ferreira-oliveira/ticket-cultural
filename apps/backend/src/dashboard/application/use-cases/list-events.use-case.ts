import {
  DASHBOARD_MAX_PAGE_SIZE,
  DASHBOARD_PAGE_SIZE,
  DASHBOARD_PERMISSIONS,
  type DashboardFilter,
  type EventOccupancy,
  type PageResult,
} from '@repo/utils';
import { DateRange } from '../../domain/date-range';
import { predominantAgeBand } from '../../domain/age-band';
import {
  audienceFilterActive,
  countBands,
  filterAudience,
} from '../../domain/indicators';
import { toEventOccupancy } from '../../domain/occupancy';
import { authorize, withAudit, type Actor, type AuditDeps } from '../audit';
import { mapDomainError } from '../dashboard-errors';
import type { DashboardDataPort } from '../ports/dashboard-data.port';

export type EventSortField =
  | 'name'
  | 'startsAt'
  | 'occupancyRate'
  | 'predominantAgeBand';
export type SortDirection = 'asc' | 'desc';

export interface ListEventsInput {
  actor: Actor;
  filter: DashboardFilter;
  sortBy?: EventSortField;
  sortDir?: SortDirection;
  page?: number;
  pageSize?: number;
}

function compareNullableNumbers(
  a: number | null,
  b: number | null,
  direction: SortDirection,
): number {
  if (a === null && b === null) {
    return 0;
  }
  if (a === null) {
    return 1;
  }
  if (b === null) {
    return -1;
  }
  return (a - b) * (direction === 'asc' ? 1 : -1);
}

function compareStrings(
  a: string,
  b: string,
  direction: SortDirection,
): number {
  return a.localeCompare(b) * (direction === 'asc' ? 1 : -1);
}

export class ListEventsUseCase {
  constructor(private readonly deps: AuditDeps & { data: DashboardDataPort }) {}

  async execute(input: ListEventsInput): Promise<PageResult<EventOccupancy>> {
    const sortBy = input.sortBy ?? 'startsAt';
    const sortDir = input.sortDir ?? 'desc';
    const page = Math.max(1, input.page ?? 1);
    const pageSize = Math.min(
      DASHBOARD_MAX_PAGE_SIZE,
      Math.max(1, input.pageSize ?? DASHBOARD_PAGE_SIZE),
    );
    const parameters = {
      ...input.filter,
      sortBy,
      sortDir,
      page,
      pageSize,
    };
    await authorize(
      this.deps,
      input.actor,
      DASHBOARD_PERMISSIONS.READ,
      'FILTER',
      parameters,
    );

    return withAudit(
      this.deps,
      input.actor,
      'FILTER',
      parameters,
      'DASHBOARD_FILTER_FAILED',
      async () => {
        try {
          const now = this.deps.clock.now();
          const range = DateRange.fromFilter(
            input.filter,
            this.deps.clock.todayLocal(),
          );
          const snapshot = await this.deps.data.loadSnapshot({
            range: range.toIso(),
            categoryIds: input.filter.categoryIds,
          });
          const audience = filterAudience(snapshot.attendances, input.filter);
          const categoryIds = input.filter.categoryIds ?? [];
          const categoryEvents = categoryIds.length
            ? snapshot.events.filter((event) =>
                categoryIds.includes(event.categoryId),
              )
            : snapshot.events;
          const visible = audienceFilterActive(input.filter)
            ? categoryEvents.filter((event) =>
                audience.some((attendance) => attendance.eventId === event.id),
              )
            : categoryEvents;
          const audienceByEvent = new Map<string, typeof audience>();
          for (const attendance of audience) {
            const list = audienceByEvent.get(attendance.eventId) ?? [];
            list.push(attendance);
            audienceByEvent.set(attendance.eventId, list);
          }

          const items = visible.map((event) =>
            toEventOccupancy(
              event,
              predominantAgeBand(
                countBands(audienceByEvent.get(event.id) ?? []),
              ),
              now,
            ),
          );
          items.sort((a, b) => {
            if (sortBy === 'name') {
              return compareStrings(a.name, b.name, sortDir);
            }
            if (sortBy === 'occupancyRate') {
              return compareNullableNumbers(
                a.occupancyRate,
                b.occupancyRate,
                sortDir,
              );
            }
            if (sortBy === 'predominantAgeBand') {
              const left = a.predominantAgeBand;
              const right = b.predominantAgeBand;
              if (left === null && right === null) {
                return 0;
              }
              if (left === null) {
                return 1;
              }
              if (right === null) {
                return -1;
              }
              return compareStrings(left, right, sortDir);
            }
            return compareStrings(a.startsAt, b.startsAt, sortDir);
          });

          const total = items.length;
          return {
            items: items.slice((page - 1) * pageSize, page * pageSize),
            total,
            page,
            limit: pageSize,
          };
        } catch (error) {
          mapDomainError(error);
        }
      },
    );
  }
}

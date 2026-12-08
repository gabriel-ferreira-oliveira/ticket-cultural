import {
  COMPARISON_MAX_ITEMS,
  COMPARISON_MIN_ITEMS,
  DASHBOARD_PERMISSIONS,
  type ComparisonRequest,
  type ComparisonResult,
  type DashboardFilter,
} from '@repo/utils';
import { DateRange, parseIsoDate } from '../../domain/date-range';
import { InvalidComparisonSelectionError } from '../../domain/errors';
import {
  buildComparison,
  filterAudience,
  type ResolvedComparisonItem,
} from '../../domain/indicators';
import { isPartial } from '../../domain/occupancy';
import { authorize, withAudit, type Actor, type AuditDeps } from '../audit';
import { mapDomainError } from '../dashboard-errors';
import type { DashboardDataPort } from '../ports/dashboard-data.port';

export interface CompareInput {
  actor: Actor;
  filter: DashboardFilter;
  request: ComparisonRequest;
}

export class CompareUseCase {
  constructor(private readonly deps: AuditDeps & { data: DashboardDataPort }) {}

  async execute(input: CompareInput): Promise<ComparisonResult> {
    const parameters = {
      kind: input.request.kind,
      items: input.request.items,
      ...input.filter,
    };
    await authorize(
      this.deps,
      input.actor,
      DASHBOARD_PERMISSIONS.READ,
      'COMPARE',
      parameters,
    );

    return withAudit(
      this.deps,
      input.actor,
      'COMPARE',
      parameters,
      'DASHBOARD_FILTER_FAILED',
      async () => {
        try {
          this.validateSelection(input.request);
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
          const resolved: ResolvedComparisonItem[] = [];

          if (input.request.kind === 'PERIODS') {
            for (const item of input.request.items) {
              if (!item.startDate || !item.endDate) {
                throw new InvalidComparisonSelectionError(
                  'Informe o início e o fim de cada período',
                );
              }
              const itemRange = DateRange.of(
                parseIsoDate(item.startDate),
                parseIsoDate(item.endDate),
              );
              const itemSnapshot = await this.deps.data.loadSnapshot({
                range: itemRange.toIso(),
                categoryIds: input.filter.categoryIds,
              });
              const itemFilter = {
                ...input.filter,
                preset: 'CUSTOM' as const,
                startDate: item.startDate,
                endDate: item.endDate,
              };
              const itemAudience = filterAudience(
                itemSnapshot.attendances,
                itemFilter,
              );
              const itemEvents = itemSnapshot.events.filter(
                (event) => !isPartial(event, now),
              );
              const itemIds = new Set(itemEvents.map((event) => event.id));
              resolved.push({
                id: `${item.startDate}|${item.endDate}`,
                label: item.label ?? `${item.startDate} a ${item.endDate}`,
                events: itemEvents,
                attendances: itemAudience.filter((attendance) =>
                  itemIds.has(attendance.eventId),
                ),
              });
            }
          } else if (input.request.kind === 'EVENTS') {
            for (const item of input.request.items) {
              const event = snapshot.events.find(
                (candidate) => candidate.id === item.id,
              );
              if (!event || isPartial(event, now)) {
                throw new InvalidComparisonSelectionError(
                  'Evento inválido ou futuro para comparação',
                );
              }
              resolved.push({
                id: event.id,
                label: event.name,
                events: [event],
                attendances: audience.filter(
                  (attendance) => attendance.eventId === event.id,
                ),
              });
            }
          } else {
            for (const item of input.request.items) {
              const events = snapshot.events.filter(
                (event) =>
                  event.categoryId === item.id && !isPartial(event, now),
              );
              if (events.length === 0) {
                throw new InvalidComparisonSelectionError(
                  'Categoria inválida para comparação',
                );
              }
              const ids = new Set(events.map((event) => event.id));
              resolved.push({
                id: item.id ?? '',
                label: events[0].categoryName,
                events,
                attendances: audience.filter((attendance) =>
                  ids.has(attendance.eventId),
                ),
              });
            }
          }

          return buildComparison(input.request.kind, resolved);
        } catch (error) {
          mapDomainError(error);
        }
      },
    );
  }

  private validateSelection(request: ComparisonRequest): void {
    if (
      request.items.length < COMPARISON_MIN_ITEMS ||
      request.items.length > COMPARISON_MAX_ITEMS
    ) {
      throw new InvalidComparisonSelectionError();
    }
    const keys = request.items.map((item) =>
      request.kind === 'PERIODS'
        ? `${item.startDate ?? ''}|${item.endDate ?? ''}`
        : (item.id ?? ''),
    );
    if (keys.some((key) => key === '' || key === '|')) {
      throw new InvalidComparisonSelectionError();
    }
    if (new Set(keys).size !== keys.length) {
      throw new InvalidComparisonSelectionError();
    }
  }
}

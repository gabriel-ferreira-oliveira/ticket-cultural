import {
  DASHBOARD_PERMISSIONS,
  type AnalyticalReport,
  type DashboardOverview,
  type ReportRequest,
} from '@repo/utils';
import { DateRange, parseIsoDate } from '../../domain/date-range';
import {
  InsufficientDataError,
  InvalidReportParametersError,
  EventNotFoundError,
} from '../../domain/errors';
import {
  buildAccessibilityIndicator,
  buildAgeDistribution,
  buildLocationDistribution,
  buildRetentionIndicator,
  filterAudience,
} from '../../domain/indicators';
import { isPartial } from '../../domain/occupancy';
import { buildOverview } from '../../domain/overview-builder';
import { authorize, withAudit, type Actor, type AuditDeps } from '../audit';
import { mapDomainError } from '../dashboard-errors';
import type { DashboardDataPort } from '../ports/dashboard-data.port';
import type { DashboardSettingsPort } from '../ports/dashboard-settings.port';
import type { ReportGeneratorPort } from '../ports/report-generator.port';

export interface GenerateReportInput {
  actor: Actor;
  request: ReportRequest;
}

export class GenerateReportUseCase {
  constructor(
    private readonly deps: AuditDeps & {
      data: DashboardDataPort;
      settings: DashboardSettingsPort;
      reportGenerator: ReportGeneratorPort;
    },
  ) {}

  async execute(input: GenerateReportInput): Promise<AnalyticalReport> {
    const parameters = { ...input.request };
    await authorize(
      this.deps,
      input.actor,
      DASHBOARD_PERMISSIONS.REPORT,
      'REPORT',
      parameters,
    );

    return withAudit(
      this.deps,
      input.actor,
      'REPORT',
      parameters,
      'DASHBOARD_REPORT_FAILED',
      async () => {
        try {
          this.validateRequest(input.request);
          const now = this.deps.clock.now();
          const range = DateRange.of(
            parseIsoDate(input.request.startDate),
            parseIsoDate(input.request.endDate),
          );
          const [settings, snapshot] = await Promise.all([
            this.deps.settings.get(),
            this.deps.data.loadSnapshot({
              range: range.toIso(),
              categoryIds: input.request.categoryId
                ? [input.request.categoryId]
                : undefined,
            }),
          ]);

          const selectedEvent = input.request.eventId
            ? snapshot.events.find(
                (event) => event.id === input.request.eventId,
              )
            : null;
          if (input.request.eventId && !selectedEvent) {
            throw new EventNotFoundError();
          }

          const filter = {
            preset: 'CUSTOM' as const,
            startDate: input.request.startDate,
            endDate: input.request.endDate,
            categoryIds: input.request.categoryId
              ? [input.request.categoryId]
              : undefined,
          };
          const baseAudience = filterAudience(snapshot.attendances, filter);
          const audience = selectedEvent
            ? baseAudience.filter(
                (attendance) => attendance.eventId === selectedEvent.id,
              )
            : baseAudience;
          const eligibleEvents = snapshot.events.filter(
            (event) =>
              !isPartial(event, now) &&
              (!selectedEvent || event.id === selectedEvent.id),
          );
          const overview = buildOverview({
            snapshot: {
              ...snapshot,
              events: selectedEvent ? [selectedEvent] : snapshot.events,
              attendances: audience,
              retentionHistory: snapshot.retentionHistory,
            },
            filter,
            window: settings.retention,
            now,
            granularity: 'MONTH',
            range: range.toIso(),
          });
          if (overview.insufficientData || eligibleEvents.length === 0) {
            throw new InsufficientDataError();
          }

          const eligibleIds = new Set(eligibleEvents.map((event) => event.id));
          const eligibleAudience = audience.filter((attendance) =>
            eligibleIds.has(attendance.eventId),
          );
          const personIds = new Set(
            eligibleAudience.map((attendance) => attendance.attendeeId),
          );
          let comparisonOverview: DashboardOverview | undefined;
          if (input.request.comparePeriod) {
            const comparisonRange = DateRange.of(
              parseIsoDate(input.request.comparePeriod.startDate),
              parseIsoDate(input.request.comparePeriod.endDate),
            );
            const comparisonSnapshot = await this.deps.data.loadSnapshot({
              range: comparisonRange.toIso(),
              categoryIds: input.request.categoryId
                ? [input.request.categoryId]
                : undefined,
            });
            const comparisonFilter = {
              ...filter,
              startDate: input.request.comparePeriod.startDate,
              endDate: input.request.comparePeriod.endDate,
            };
            comparisonOverview = buildOverview({
              snapshot: {
                ...comparisonSnapshot,
                attendances: filterAudience(
                  comparisonSnapshot.attendances,
                  comparisonFilter,
                ),
              },
              filter: comparisonFilter,
              window: settings.retention,
              now,
              granularity: 'MONTH',
              range: comparisonRange.toIso(),
            });
          }
          const report = await this.deps.reportGenerator.generate({
            generatedAt: now,
            generatedBy: input.actor.name,
            parameters: {
              startDate: input.request.startDate,
              endDate: input.request.endDate,
              categoryId: input.request.categoryId ?? null,
              eventId: input.request.eventId ?? null,
              comparePeriod: input.request.comparePeriod ?? null,
            },
            overview,
            comparisonOverview,
            ageDistribution: buildAgeDistribution(eligibleAudience),
            locationDistribution: buildLocationDistribution(eligibleAudience),
            accessibility: buildAccessibilityIndicator(eligibleAudience),
            retention: buildRetentionIndicator(
              eligibleAudience,
              snapshot.retentionHistory.filter(
                (fact) =>
                  personIds.has(fact.personId) &&
                  fact.eventStartsAt.getTime() <= now.getTime(),
              ),
              settings.retention,
            ),
            eventsConsidered: eligibleEvents.map((event) => ({
              id: event.id,
              name: event.name,
            })),
          });
          return report;
        } catch (error) {
          mapDomainError(error);
        }
      },
    );
  }

  private validateRequest(request: ReportRequest): void {
    if (!request.startDate || !request.endDate) {
      throw new InvalidReportParametersError('Informe o período do relatório');
    }
    if (request.categoryId && request.eventId) {
      throw new InvalidReportParametersError(
        'Escolha categoria ou evento, não os dois',
      );
    }
    if (request.comparePeriod) {
      if (!request.comparePeriod.startDate || !request.comparePeriod.endDate) {
        throw new InvalidReportParametersError(
          'Informe o período de comparação',
        );
      }
      DateRange.of(
        parseIsoDate(request.comparePeriod.startDate),
        parseIsoDate(request.comparePeriod.endDate),
      );
    }
  }
}

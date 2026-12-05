import type {
  DashboardFilter,
  DashboardOverview,
  TrendPoint,
} from '@repo/utils';
import {
  aggregateOccupancy,
  isPartial,
  netCapacity,
  round1,
  toEventOccupancy,
} from './occupancy';
import { predominantAgeBand } from './age-band';
import {
  audienceFilterActive,
  buildAccessibilityIndicator,
  buildRetentionIndicator,
  countBands,
  filterAudience,
} from './indicators';
import type { DashboardSnapshot, EventFact, RetentionWindow } from './facts';

export type TrendGranularity = 'WEEK' | 'MONTH';

export interface BuildOverviewInput {
  snapshot: DashboardSnapshot;
  filter: DashboardFilter;
  window: RetentionWindow;
  now: Date;
  granularity: TrendGranularity;
  range: { start: string; end: string };
}

function bucketStart(localDate: string, granularity: TrendGranularity): string {
  if (granularity === 'MONTH') {
    return `${localDate.slice(0, 7)}-01`;
  }
  const date = new Date(`${localDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

export function buildTrend(
  events: EventFact[],
  granularity: TrendGranularity,
): TrendPoint[] {
  const buckets = new Map<string, { valid: number; capacity: number }>();
  for (const event of events) {
    const key = bucketStart(event.startsAtLocalDate, granularity);
    const current = buckets.get(key) ?? { valid: 0, capacity: 0 };
    current.valid += event.validTickets;
    current.capacity += netCapacity(event.totalSeats, event.blockedSeats);
    buckets.set(key, current);
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([bucket, value]) => ({
      bucketStart: bucket,
      granularity,
      occupancyRate:
        value.capacity === 0
          ? null
          : round1((value.valid / value.capacity) * 100),
    }));
}

export function buildOverview(input: BuildOverviewInput): DashboardOverview {
  const { snapshot, filter, now, window } = input;
  const audience = filterAudience(snapshot.attendances, filter);
  const hasAudienceFilter = audienceFilterActive(filter);
  const categoryIds = filter.categoryIds ?? [];

  const categoryEvents = categoryIds.length
    ? snapshot.events.filter((event) => categoryIds.includes(event.categoryId))
    : snapshot.events;
  const visibleEvents = hasAudienceFilter
    ? categoryEvents.filter((event) =>
        audience.some((attendance) => attendance.eventId === event.id),
      )
    : categoryEvents;
  const eligibleEvents = visibleEvents.filter(
    (event) => !isPartial(event, now),
  );
  const eligibleIds = new Set(eligibleEvents.map((event) => event.id));
  const eligibleAudience = audience.filter((attendance) =>
    eligibleIds.has(attendance.eventId),
  );
  const audienceByEvent = new Map<string, typeof audience>();
  for (const attendance of audience) {
    const list = audienceByEvent.get(attendance.eventId) ?? [];
    list.push(attendance);
    audienceByEvent.set(attendance.eventId, list);
  }

  const eventOccupancies = visibleEvents.map((event) =>
    toEventOccupancy(
      event,
      predominantAgeBand(countBands(audienceByEvent.get(event.id) ?? [])),
      now,
    ),
  );

  const eligiblePersonIds = new Set(
    eligibleAudience.map((attendance) => attendance.attendeeId),
  );
  const retentionHistory = snapshot.retentionHistory.filter(
    (fact) =>
      eligiblePersonIds.has(fact.personId) &&
      fact.eventStartsAt.getTime() <= now.getTime(),
  );
  const retention = buildRetentionIndicator(
    eligibleAudience,
    retentionHistory,
    window,
  );
  const peopleWithDisability =
    buildAccessibilityIndicator(eligibleAudience).totalPeople;

  const insufficientData =
    eligibleEvents.length === 0 ||
    (hasAudienceFilter
      ? eligibleAudience.length === 0
      : eligibleEvents.every((event) => event.validTickets === 0));

  return {
    generatedAt: now.toISOString(),
    range: input.range,
    kpis: {
      averageOccupancyRate: aggregateOccupancy(
        eligibleEvents.map((event) => ({
          validTickets: event.validTickets,
          netCapacity: netCapacity(event.totalSeats, event.blockedSeats),
        })),
      ),
      validTickets: hasAudienceFilter
        ? eligibleAudience.length
        : eligibleEvents.reduce((sum, event) => sum + event.validTickets, 0),
      eventCount: eligibleEvents.length,
      retentionRate: retention.rate,
      peopleWithDisability,
    },
    events: eventOccupancies,
    trend: insufficientData
      ? []
      : buildTrend(eligibleEvents, input.granularity),
    previousYearTrend: null,
    insufficientData,
  };
}

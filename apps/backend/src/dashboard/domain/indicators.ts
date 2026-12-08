import {
  AGE_BANDS,
  DISABILITY_TYPES,
  type AccessibilityIndicator,
  type AgeBand,
  type AgeDistribution,
  type ComparisonItem,
  type ComparisonKind,
  type ComparisonResult,
  type DashboardFilter,
  type EventDetail,
  type LocationDistribution,
  type LocationDistributionItem,
  type ProtectedCount,
  type RetentionIndicator,
  type SeatTypeOccupancy,
} from '@repo/utils';
import { predominantAgeBand, toAgeBand } from './age-band';
import type {
  AttendanceFact,
  EventFact,
  RetentionFact,
  RetentionWindow,
} from './facts';
import { aggregateOccupancy, netCapacity, toEventOccupancy } from './occupancy';
import { computeRetention } from './retention';
import { protectCount, protectDistribution } from './small-group-protection';

export function distinctByAttendee(
  attendances: AttendanceFact[],
): AttendanceFact[] {
  const first = new Map<string, AttendanceFact>();
  for (const attendance of attendances) {
    const current = first.get(attendance.attendeeId);
    if (
      !current ||
      attendance.eventStartsAt.getTime() < current.eventStartsAt.getTime()
    ) {
      first.set(attendance.attendeeId, attendance);
    }
  }
  return [...first.values()];
}

export function audienceFilterActive(filter: DashboardFilter): boolean {
  return Boolean(
    filter.ageBands?.length ||
    filter.neighborhoods?.length ||
    filter.postalCodes?.length ||
    filter.disabilityTypes?.length,
  );
}

export function filterAudience(
  attendances: AttendanceFact[],
  filter: DashboardFilter,
): AttendanceFact[] {
  return attendances.filter((attendance) => {
    if (
      filter.ageBands?.length &&
      (attendance.ageAtEvent === null ||
        !filter.ageBands.includes(toAgeBand(attendance.ageAtEvent)))
    ) {
      return false;
    }
    if (
      filter.neighborhoods?.length &&
      (attendance.neighborhood === null ||
        !filter.neighborhoods.includes(attendance.neighborhood))
    ) {
      return false;
    }
    if (
      filter.postalCodes?.length &&
      (attendance.postalCode === null ||
        !filter.postalCodes.includes(attendance.postalCode))
    ) {
      return false;
    }
    if (
      filter.disabilityTypes?.length &&
      !attendance.disabilityTypes.some((type) =>
        filter.disabilityTypes?.includes(type),
      )
    ) {
      return false;
    }
    return true;
  });
}

export function countBands(
  attendances: AttendanceFact[],
): Partial<Record<AgeBand, number>> {
  const counts: Partial<Record<AgeBand, number>> = {};
  for (const attendance of distinctByAttendee(attendances)) {
    if (attendance.ageAtEvent === null) {
      continue;
    }
    const band = toAgeBand(attendance.ageAtEvent);
    counts[band] = (counts[band] ?? 0) + 1;
  }
  return counts;
}

export function buildAgeDistribution(
  attendances: AttendanceFact[],
): AgeDistribution {
  const counts = Object.fromEntries(
    AGE_BANDS.map((band) => [band, 0]),
  ) as Record<AgeBand, number>;
  let notInformed = 0;

  for (const attendance of distinctByAttendee(attendances)) {
    if (attendance.ageAtEvent === null) {
      notInformed += 1;
      continue;
    }
    const band = toAgeBand(attendance.ageAtEvent);
    counts[band] += 1;
  }

  const protectedCounts = protectDistribution(counts);
  const rawPredominant = predominantAgeBand(counts);
  const predominantAgeBandValue =
    rawPredominant && protectedCounts[rawPredominant].suppressed
      ? null
      : rawPredominant;

  return {
    items: AGE_BANDS.map((ageBand) => ({
      ageBand,
      count: protectedCounts[ageBand],
    })),
    predominantAgeBand: predominantAgeBandValue,
    notInformed: protectCount(notInformed),
  };
}

export function buildLocationDistribution(
  attendances: AttendanceFact[],
): LocationDistribution {
  const grouped = new Map<
    string,
    { neighborhood: string; postalCode: string | null; count: number }
  >();
  let notInformed = 0;

  for (const attendance of distinctByAttendee(attendances)) {
    const neighborhood = attendance.neighborhood ?? 'NOT_INFORMED';
    const postalCode = attendance.postalCode ?? null;
    if (attendance.neighborhood === null || attendance.postalCode === null) {
      notInformed += 1;
    }
    const key = `${neighborhood}|${postalCode ?? ''}`;
    const current = grouped.get(key);
    if (current) {
      current.count += 1;
    } else {
      grouped.set(key, { neighborhood, postalCode, count: 1 });
    }
  }

  const counts: Record<string, number> = {};
  for (const [key, item] of grouped) {
    counts[key] = item.count;
  }
  const protectedCounts = protectDistribution(counts);
  const items: LocationDistributionItem[] = [...grouped.entries()]
    .map(([key, item]) => ({ key, ...item }))
    .sort(
      (a, b) =>
        b.count - a.count ||
        a.neighborhood.localeCompare(b.neighborhood) ||
        (a.postalCode ?? '').localeCompare(b.postalCode ?? ''),
    )
    .map((item) => ({
      neighborhood: item.neighborhood,
      postalCode: item.postalCode,
      count: protectedCounts[item.key],
    }));

  return {
    items,
    notInformed: protectCount(notInformed),
  };
}

export function buildAccessibilityIndicator(
  attendances: AttendanceFact[],
): AccessibilityIndicator {
  const people = distinctByAttendee(attendances);
  const withDisability = people.filter(
    (attendance) => attendance.disabilityTypes.length > 0,
  );
  return {
    totalPeople: protectCount(withDisability.length),
    byType: DISABILITY_TYPES.map((type) => ({
      type,
      count: protectCount(
        withDisability.filter((attendance) =>
          attendance.disabilityTypes.includes(type),
        ).length,
      ),
    })),
  };
}

function firstAttendanceByPerson(
  attendances: AttendanceFact[],
): Map<string, AttendanceFact> {
  const first = new Map<string, AttendanceFact>();
  for (const attendance of attendances) {
    const current = first.get(attendance.attendeeId);
    if (
      !current ||
      attendance.eventStartsAt.getTime() < current.eventStartsAt.getTime()
    ) {
      first.set(attendance.attendeeId, attendance);
    }
  }
  return first;
}

export function buildRetentionIndicator(
  inPeriod: AttendanceFact[],
  history: RetentionFact[],
  window: RetentionWindow,
): RetentionIndicator {
  const facts = inPeriod.map((attendance) => ({
    personId: attendance.attendeeId,
    eventId: attendance.eventId,
    eventStartsAt: attendance.eventStartsAt,
  }));
  const result = computeRetention(facts, history, window);
  const first = firstAttendanceByPerson(inPeriod);
  const returnedCounts: Partial<Record<AgeBand, number>> = {};

  for (const personId of result.returnedPersonIds) {
    const attendance = first.get(personId);
    if (!attendance || attendance.ageAtEvent === null) {
      continue;
    }
    const band = toAgeBand(attendance.ageAtEvent);
    returnedCounts[band] = (returnedCounts[band] ?? 0) + 1;
  }

  const rawMostFrequent = predominantAgeBand(returnedCounts);
  const mostFrequentAgeBand =
    rawMostFrequent &&
    protectCount(returnedCounts[rawMostFrequent] ?? 0).suppressed
      ? null
      : rawMostFrequent;

  return {
    rate: result.rate,
    baseSize: protectCount(result.base),
    returned: protectCount(result.returned),
    window,
    mostFrequentAgeBand,
  };
}

export function buildEventDetail(
  event: EventFact,
  attendances: AttendanceFact[],
  now: Date,
): EventDetail {
  const ageDistribution = buildAgeDistribution(attendances);
  const occupancy = toEventOccupancy(
    event,
    ageDistribution.predominantAgeBand,
    now,
  );
  const seatsByType: SeatTypeOccupancy[] = event.seatFacts.map((seat) => ({
    seatType: seat.type,
    registered: seat.registered,
    occupied: seat.occupied,
    blocked: seat.blocked,
    available: Math.max(0, seat.registered - seat.blocked - seat.occupied),
  }));
  const totalSeats = event.seatFacts.reduce(
    (sum, seat) => sum + seat.registered,
    0,
  );

  return {
    ...occupancy,
    totalSeats,
    seatsByType,
    ageDistribution,
    locationDistribution: buildLocationDistribution(attendances),
    peopleWithDisability: buildAccessibilityIndicator(attendances).totalPeople,
  };
}

export interface EventPerformance {
  occupancyRate: number | null;
  predominantAgeBand: AgeBand | null;
  peopleWithDisability: ProtectedCount;
}

export function summarizeEvents(
  events: EventFact[],
  attendances: AttendanceFact[],
): EventPerformance {
  return {
    occupancyRate: aggregateOccupancy(
      events.map((event) => ({
        validTickets: event.validTickets,
        netCapacity: netCapacity(event.totalSeats, event.blockedSeats),
      })),
    ),
    predominantAgeBand: predominantAgeBand(countBands(attendances)),
    peopleWithDisability: buildAccessibilityIndicator(attendances).totalPeople,
  };
}

export interface ResolvedComparisonItem {
  id: string;
  label: string;
  events: EventFact[];
  attendances: AttendanceFact[];
}

export function buildComparison(
  kind: ComparisonKind,
  items: ResolvedComparisonItem[],
): ComparisonResult {
  const comparisonItems: ComparisonItem[] = items.map((item) => {
    const performance = summarizeEvents(item.events, item.attendances);
    return {
      id: item.id,
      label: item.label,
      occupancyRate: performance.occupancyRate,
      predominantAgeBand: performance.predominantAgeBand,
      peopleWithDisability: performance.peopleWithDisability,
    };
  });
  return { kind, items: comparisonItems };
}

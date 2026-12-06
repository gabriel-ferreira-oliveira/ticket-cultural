import type { DashboardFilter } from '@repo/utils';
import type { AttendanceFact, DashboardSnapshot, EventFact } from './facts';
import { buildOverview, buildTrend } from './overview-builder';

const NOW = new Date('2026-11-30T12:00:00Z');
const WINDOW = { value: 12, unit: 'MONTH' as const };

function event(overrides: Partial<EventFact> = {}): EventFact {
  return {
    id: 'e1',
    name: 'Evento 1',
    categoryId: 'c1',
    categoryName: 'Música',
    startsAt: new Date('2026-11-18T22:00:00Z'),
    startsAtLocalDate: '2026-11-18',
    totalSeats: 390,
    blockedSeats: 2,
    issuedTickets: 131,
    validTickets: 126,
    seatFacts: [],
    ...overrides,
  };
}

function attendance(
  attendeeId: string,
  overrides: Partial<AttendanceFact> = {},
): AttendanceFact {
  return {
    attendeeId,
    eventId: 'e1',
    eventStartsAt: new Date('2026-11-18T22:00:00Z'),
    ageAtEvent: 30,
    neighborhood: 'Centro',
    postalCode: '29010',
    disabilityTypes: [],
    ...overrides,
  };
}

function snapshot(
  events: EventFact[],
  attendances: AttendanceFact[],
  retentionHistory = attendances.map((item) => ({
    personId: item.attendeeId,
    eventId: item.eventId,
    eventStartsAt: item.eventStartsAt,
  })),
): DashboardSnapshot {
  return { events, attendances, retentionHistory };
}

function overview(
  snapshotValue: DashboardSnapshot,
  filter: DashboardFilter = { preset: 'SIX_MONTHS' },
) {
  return buildOverview({
    snapshot: snapshotValue,
    filter,
    window: WINDOW,
    now: NOW,
    granularity: 'MONTH',
    range: { start: '2026-06-01', end: '2026-11-30' },
  });
}

describe('Montagem do painel', () => {
  it('exclui evento futuro das médias, mas o exibe como parcial', () => {
    const future = event({
      id: 'e2',
      name: 'Evento futuro',
      startsAt: new Date('2026-12-16T22:00:00Z'),
      startsAtLocalDate: '2026-12-16',
      validTickets: 100,
    });
    const people = [
      ...Array.from({ length: 6 }, (_, i) => attendance(`p${i}`)),
      attendance('f1', {
        eventId: 'e2',
        eventStartsAt: new Date('2026-12-16T22:00:00Z'),
      }),
    ];
    const result = overview(snapshot([event(), future], people));
    expect(result.kpis.eventCount).toBe(1);
    expect(result.kpis.averageOccupancyRate).toBe(32.5);
    expect(result.events).toHaveLength(2);
    expect(result.events.find((item) => item.eventId === 'e2')?.isPartial).toBe(
      true,
    );
    expect(result.trend).toHaveLength(1);
  });

  it('retorna dados insuficientes sem evento elegível', () => {
    const result = overview(snapshot([], []));
    expect(result.insufficientData).toBe(true);
    expect(result.trend).toEqual([]);
    expect(result.kpis.eventCount).toBe(0);
  });

  it('aplica filtro de público à população, não à taxa do evento', () => {
    const people = [
      ...Array.from({ length: 6 }, (_, i) =>
        attendance(`a${i}`, { ageAtEvent: 50 }),
      ),
      ...Array.from({ length: 5 }, (_, i) =>
        attendance(`b${i}`, { ageAtEvent: 30 }),
      ),
    ];
    const result = overview(snapshot([event()], people), {
      preset: 'SIX_MONTHS',
      ageBands: ['AGE_45_59'],
    });
    expect(result.kpis.validTickets).toBe(6);
    expect(result.kpis.averageOccupancyRate).toBe(32.5);
    expect(result.events).toHaveLength(1);
  });

  it('fica insuficiente quando o filtro de público não encontra ninguém', () => {
    const result = overview(snapshot([event()], [attendance('p1')]), {
      preset: 'SIX_MONTHS',
      ageBands: ['AGE_60_PLUS'],
    });
    expect(result.insufficientData).toBe(true);
    expect(result.events).toEqual([]);
  });

  it('aplica filtro de categoria', () => {
    const other = event({
      id: 'e2',
      categoryId: 'c2',
      categoryName: 'Teatro',
    });
    const result = overview(snapshot([event(), other], [attendance('p1')]), {
      preset: 'SIX_MONTHS',
      categoryIds: ['c1'],
    });
    expect(result.events.map((item) => item.eventId)).toEqual(['e1']);
  });

  it('calcula retenção e tendência com eventos elegíveis', () => {
    const people = Array.from({ length: 6 }, (_, i) => attendance(`p${i}`));
    const history = [
      ...people.map((item) => ({
        personId: item.attendeeId,
        eventId: 'e1',
        eventStartsAt: item.eventStartsAt,
      })),
      ...people.slice(0, 3).map((item) => ({
        personId: item.attendeeId,
        eventId: 'e2',
        eventStartsAt: new Date('2026-11-25T00:00:00Z'),
      })),
    ];
    const result = overview(snapshot([event()], people, history));
    expect(result.kpis.retentionRate).toBe(50);
    expect(result.trend[0]).toMatchObject({
      bucketStart: '2026-11-01',
      granularity: 'MONTH',
    });
  });

  it('usa média ponderada entre eventos', () => {
    const other = event({
      id: 'e2',
      name: 'Evento 2',
      startsAt: new Date('2026-10-18T22:00:00Z'),
      startsAtLocalDate: '2026-10-18',
      totalSeats: 100,
      blockedSeats: 0,
      issuedTickets: 10,
      validTickets: 10,
    });
    const result = overview(snapshot([event(), other], [attendance('p1')]));
    expect(result.kpis.averageOccupancyRate).toBe(27.9);
  });

  it('agrupa a tendência por mês', () => {
    const events = [
      event({ id: 'e1', startsAtLocalDate: '2026-10-02' }),
      event({ id: 'e2', startsAtLocalDate: '2026-10-20' }),
      event({ id: 'e3', startsAtLocalDate: '2026-11-10' }),
    ];
    const trend = buildTrend(events, 'MONTH');
    expect(trend.map((item) => item.bucketStart)).toEqual([
      '2026-10-01',
      '2026-11-01',
    ]);
    expect(trend[0].occupancyRate).toBe(32.5);
  });
});

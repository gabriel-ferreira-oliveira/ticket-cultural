import type { AttendanceFact, EventFact } from './facts';
import {
  buildAccessibilityIndicator,
  buildAgeDistribution,
  buildComparison,
  buildEventDetail,
  buildLocationDistribution,
  buildRetentionIndicator,
  distinctByAttendee,
  summarizeEvents,
} from './indicators';

function event(overrides: Partial<EventFact> = {}): EventFact {
  return {
    id: 'e1',
    name: 'Concerto de câmara',
    categoryId: 'c1',
    categoryName: 'Música',
    startsAt: new Date('2026-11-18T22:00:00Z'),
    startsAtLocalDate: '2026-11-18',
    totalSeats: 390,
    blockedSeats: 2,
    issuedTickets: 131,
    validTickets: 126,
    seatFacts: [
      { type: 'SIMPLES', registered: 372, occupied: 120, blocked: 2 },
      { type: 'DUPLO', registered: 10, occupied: 5, blocked: 0 },
      { type: 'CADEIRANTE', registered: 8, occupied: 1, blocked: 0 },
    ],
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

describe('Indicadores', () => {
  it('mantém uma pessoa por período usando o primeiro evento', () => {
    const first = attendance('p1', {
      eventId: 'e1',
      eventStartsAt: new Date('2026-01-01T00:00:00Z'),
      ageAtEvent: 20,
    });
    const later = attendance('p1', {
      eventId: 'e2',
      eventStartsAt: new Date('2026-06-01T00:00:00Z'),
      ageAtEvent: 21,
    });
    expect(distinctByAttendee([later, first])).toEqual([first]);
  });

  it('monta a distribuição por faixa etária e destaca a predominante', () => {
    const people = [
      ...Array.from({ length: 6 }, (_, i) =>
        attendance(`a${i}`, { ageAtEvent: 35 }),
      ),
      ...Array.from({ length: 5 }, (_, i) =>
        attendance(`b${i}`, { ageAtEvent: 20 }),
      ),
    ];
    const result = buildAgeDistribution(people);
    expect(result.predominantAgeBand).toBe('AGE_30_44');
    expect(result.items.find((i) => i.ageBand === 'AGE_30_44')?.count).toEqual({
      value: 6,
      suppressed: false,
    });
    expect(result.items.find((i) => i.ageBand === 'AGE_18_29')?.count).toEqual({
      value: 5,
      suppressed: false,
    });
  });

  it('não destaca faixa predominante suprimida', () => {
    const people = [
      ...Array.from({ length: 4 }, (_, i) =>
        attendance(`a${i}`, { ageAtEvent: 35 }),
      ),
      attendance('b1', { ageAtEvent: 20 }),
    ];
    const result = buildAgeDistribution(people);
    expect(result.predominantAgeBand).toBeNull();
    expect(
      result.items.find((i) => i.ageBand === 'AGE_30_44')?.count.suppressed,
    ).toBe(true);
  });

  it('protege bairros pequenos e aplica supressão complementar', () => {
    const people = [
      ...Array.from({ length: 6 }, (_, i) =>
        attendance(`a${i}`, { neighborhood: 'Centro', postalCode: '29010' }),
      ),
      ...Array.from({ length: 5 }, (_, i) =>
        attendance(`b${i}`, {
          neighborhood: 'Jardim América',
          postalCode: '29020',
        }),
      ),
      attendance('c1', { neighborhood: 'Vila Nova', postalCode: '29030' }),
    ];
    const result = buildLocationDistribution(people);
    expect(result.items).toHaveLength(3);
    expect(result.items[0]).toMatchObject({
      neighborhood: 'Centro',
      count: { value: 6, suppressed: false },
    });
    expect(result.items.filter((item) => item.count.suppressed)).toHaveLength(
      2,
    );
  });

  it('conta PcD por tipo e uma vez no total', () => {
    const people = [
      ...Array.from({ length: 6 }, (_, i) =>
        attendance(`a${i}`, { disabilityTypes: ['VISUAL'] }),
      ),
      attendance('b1', {
        disabilityTypes: ['VISUAL', 'AUDITIVA'],
      }),
    ];
    const result = buildAccessibilityIndicator(people);
    expect(result.totalPeople).toEqual({ value: 7, suppressed: false });
    expect(result.byType.find((item) => item.type === 'VISUAL')?.count).toEqual(
      { value: 7, suppressed: false },
    );
    expect(
      result.byType.find((item) => item.type === 'AUDITIVA')?.count,
    ).toEqual({
      value: null,
      suppressed: true,
      reason: 'SMALL_GROUP',
    });
  });

  it('calcula retenção com base e retorno protegidos', () => {
    const people = Array.from({ length: 6 }, (_, i) =>
      attendance(`p${i}`, {
        eventId: 'e1',
        eventStartsAt: new Date('2026-01-10T00:00:00Z'),
      }),
    );
    const history = [
      ...people.map((p) => ({
        personId: p.attendeeId,
        eventId: 'e1',
        eventStartsAt: new Date('2026-01-10T00:00:00Z'),
      })),
      ...people.slice(0, 3).map((p) => ({
        personId: p.attendeeId,
        eventId: 'e2',
        eventStartsAt: new Date('2026-06-10T00:00:00Z'),
      })),
    ];
    const result = buildRetentionIndicator(people, history, {
      value: 12,
      unit: 'MONTH',
    });
    expect(result.rate).toBe(50);
    expect(result.baseSize).toEqual({ value: 6, suppressed: false });
    expect(result.returned).toEqual({
      value: null,
      suppressed: true,
      reason: 'SMALL_GROUP',
    });
    expect(result.mostFrequentAgeBand).toBeNull();
  });

  it('monta o detalhe do evento com capacidade, assentos e público', () => {
    const people = Array.from({ length: 6 }, (_, i) =>
      attendance(`p${i}`, { ageAtEvent: 35 }),
    );
    const detail = buildEventDetail(
      event(),
      people,
      new Date('2026-11-30T12:00:00Z'),
    );
    expect(detail).toMatchObject({
      eventId: 'e1',
      netCapacity: 388,
      validTickets: 126,
      occupancyRate: 32.5,
      isPartial: false,
      totalSeats: 390,
    });
    expect(detail.seatsByType).toEqual([
      {
        seatType: 'SIMPLES',
        registered: 372,
        occupied: 120,
        blocked: 2,
        available: 250,
      },
      {
        seatType: 'DUPLO',
        registered: 10,
        occupied: 5,
        blocked: 0,
        available: 5,
      },
      {
        seatType: 'CADEIRANTE',
        registered: 8,
        occupied: 1,
        blocked: 0,
        available: 7,
      },
    ]);
  });

  it('resume eventos para comparação', () => {
    const events = [
      event({ id: 'e1', validTickets: 126, totalSeats: 390, blockedSeats: 2 }),
      event({ id: 'e2', validTickets: 100, totalSeats: 200, blockedSeats: 0 }),
    ];
    const summary = summarizeEvents(events, [
      attendance('p1', { eventId: 'e1' }),
      attendance('p2', { eventId: 'e2' }),
    ]);
    expect(summary.occupancyRate).toBe(38.4);
    expect(summary.predominantAgeBand).toBe('AGE_30_44');
    expect(summary.peopleWithDisability).toEqual({
      value: 0,
      suppressed: false,
    });
    const comparison = buildComparison('EVENTS', [
      { id: 'e1', label: 'Evento 1', events: [events[0]], attendances: [] },
      { id: 'e2', label: 'Evento 2', events: [events[1]], attendances: [] },
    ]);
    expect(comparison.items.map((item) => item.label)).toEqual([
      'Evento 1',
      'Evento 2',
    ]);
  });
});

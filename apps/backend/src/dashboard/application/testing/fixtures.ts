import type {
  AttendanceFact,
  DashboardSnapshot,
  EventFact,
} from '../../domain/facts';

export function makeEvent(overrides: Partial<EventFact> = {}): EventFact {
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

export function makeAttendance(
  overrides: Partial<AttendanceFact> = {},
): AttendanceFact {
  return {
    attendeeId: 'p1',
    eventId: 'e1',
    eventStartsAt: new Date('2026-11-18T22:00:00Z'),
    ageAtEvent: 30,
    neighborhood: 'Centro',
    postalCode: '29010',
    disabilityTypes: [],
    ...overrides,
  };
}

export function makeSnapshot(
  events: EventFact[] = [makeEvent()],
  attendances: AttendanceFact[] = [makeAttendance()],
  retentionHistory = attendances.map((item) => ({
    personId: item.attendeeId,
    eventId: item.eventId,
    eventStartsAt: item.eventStartsAt,
  })),
): DashboardSnapshot {
  return { events, attendances, retentionHistory };
}

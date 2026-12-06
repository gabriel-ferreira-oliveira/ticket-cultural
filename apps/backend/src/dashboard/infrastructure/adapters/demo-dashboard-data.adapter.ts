import { Inject, Injectable } from '@nestjs/common';
import type { DisabilityType } from '@repo/utils';
import type {
  DashboardDataPort,
  SnapshotQuery,
} from '../../application/ports/dashboard-data.port';
import { CLOCK_PORT, type ClockPort } from '../../application/ports/clock.port';
import { ageAt } from '../../domain/age-band';
import { localDateString } from '../../domain/date-range';
import type {
  AttendanceFact,
  DashboardSnapshot,
  EventFact,
  RetentionFact,
  SeatFact,
} from '../../domain/facts';

const DAY_MS = 86_400_000;
const POOL_SIZE = 1600;

const CATEGORIES = [
  { id: 'c1', name: 'Música' },
  { id: 'c2', name: 'Teatro' },
  { id: 'c3', name: 'Literatura' },
  { id: 'c4', name: 'Cinema' },
  { id: 'c5', name: 'Dança' },
] as const;

const EVENT_NAMES = [
  'Concerto de câmara',
  'Sarau de dezembro',
  'Teatro infantil',
  'Roda de choro',
  'Cinema comentado',
  'Dança contemporânea',
  'Quarteto de cordas',
  'Feira de livros',
  'Recital de piano',
  'Peça de outono',
  'Mostra de cinema',
  'Noite de jazz',
  'Contação de histórias',
  'Encontro de corais',
] as const;

const EVENT_CATEGORY_INDEX = [
  'c1',
  'c3',
  'c2',
  'c1',
  'c4',
  'c5',
  'c1',
  'c3',
  'c1',
  'c2',
  'c4',
  'c1',
  'c3',
  'c1',
] as const;

const CATEGORY_BY_ID: Record<string, { id: string; name: string }> =
  Object.fromEntries(CATEGORIES.map((category) => [category.id, category]));

const VALID_TICKETS = [
  126, 303, 353, 214, 248, 182, 320, 280, 150, 210, 260, 190, 230, 300,
] as const;

const NEIGHBORHOODS = [
  { name: 'Centro', postalCode: '29010' },
  { name: 'Jardim América', postalCode: '29020' },
  { name: 'Vila Nova', postalCode: '29030' },
  { name: 'São José', postalCode: '29040' },
  { name: 'Setor Bueno', postalCode: '74000' },
  { name: 'Setor Oeste', postalCode: '74100' },
] as const;

interface DemoPerson {
  id: string;
  birthDate: Date;
  neighborhood: string;
  postalCode: string;
  disabilityTypes: DisabilityType[];
}

@Injectable()
export class DemoDashboardDataAdapter implements DashboardDataPort {
  private readonly today: Date;
  private readonly events: EventFact[];
  private readonly attendances: AttendanceFact[];
  private readonly retentionHistory: RetentionFact[];

  constructor(@Inject(CLOCK_PORT) clock: ClockPort) {
    this.today = clock.todayLocal();
    const people = this.buildPeople();
    this.events = this.buildEvents();
    this.attendances = this.buildAttendances(people);
    this.retentionHistory = this.attendances.map((attendance) => ({
      personId: attendance.attendeeId,
      eventId: attendance.eventId,
      eventStartsAt: attendance.eventStartsAt,
    }));
  }

  loadSnapshot(query: SnapshotQuery): Promise<DashboardSnapshot> {
    const categoryIds = query.categoryIds ?? [];
    const matchesCategory = (event: EventFact): boolean =>
      categoryIds.length === 0 || categoryIds.includes(event.categoryId);
    const events = this.events.filter(
      (event) =>
        matchesCategory(event) &&
        event.startsAtLocalDate >= query.range.start &&
        event.startsAtLocalDate <= query.range.end,
    );
    const future = this.events.find((event) => event.id === 'e-future');
    if (
      future &&
      future.startsAtLocalDate >= query.range.start &&
      future.startsAtLocalDate <= query.range.end &&
      matchesCategory(future) &&
      !events.some((event) => event.id === future.id)
    ) {
      events.push(future);
    }

    const eventIds = new Set(events.map((event) => event.id));
    const attendances = this.attendances.filter((attendance) =>
      eventIds.has(attendance.eventId),
    );
    const personIds = new Set(
      attendances.map((attendance) => attendance.attendeeId),
    );
    return Promise.resolve({
      events,
      attendances,
      retentionHistory: this.retentionHistory.filter((fact) =>
        personIds.has(fact.personId),
      ),
    });
  }

  private buildPeople(): DemoPerson[] {
    return Array.from({ length: POOL_SIZE }, (_, index) => {
      const ageToday = 8 + (index % 68);
      const birthDate = new Date(
        Date.UTC(
          this.today.getUTCFullYear() - ageToday,
          index % 12,
          (index % 27) + 1,
        ),
      );
      const neighborhood = NEIGHBORHOODS[index % NEIGHBORHOODS.length];
      const disabilityTypes: DisabilityType[] = [];
      if (index % 9 === 0) {
        disabilityTypes.push('VISUAL');
      }
      if (index % 13 === 0) {
        disabilityTypes.push('AUDITIVA');
      }
      if (index % 17 === 0) {
        disabilityTypes.push('MOBILIDADE_REDUZIDA');
      }
      if (index % 23 === 0) {
        disabilityTypes.push('OUTRA');
      }
      if (index < 3) {
        return {
          id: `p${index}`,
          birthDate,
          neighborhood: 'Setor Marista',
          postalCode: '74150',
          disabilityTypes: ['OUTRA'],
        };
      }
      return {
        id: `p${index}`,
        birthDate,
        neighborhood: neighborhood.name,
        postalCode: neighborhood.postalCode,
        disabilityTypes,
      };
    });
  }

  private buildEvents(): EventFact[] {
    const events: EventFact[] = [];
    for (let index = 0; index < 14; index += 1) {
      events.push(
        this.createEvent(
          `e-current-${index}`,
          index,
          -170 + index * 12,
          false,
          false,
        ),
      );
    }
    for (let index = 0; index < 14; index += 1) {
      events.push(
        this.createEvent(
          `e-previous-${index}`,
          index,
          -535 + index * 12,
          true,
          false,
        ),
      );
    }
    events.push(this.createEvent('e-future', 0, 10, false, true));
    return events;
  }

  private createEvent(
    id: string,
    index: number,
    offsetDays: number,
    previousYear: boolean,
    future: boolean,
  ): EventFact {
    const startsAt = this.eventDate(offsetDays);
    const categoryId = EVENT_CATEGORY_INDEX[index];
    const category = CATEGORY_BY_ID[categoryId];
    const validTickets = VALID_TICKETS[index % VALID_TICKETS.length];
    const issuedTickets = validTickets + 5;
    const name = future
      ? 'Concerto de câmara (em breve)'
      : previousYear
        ? `${EVENT_NAMES[index]} (ano anterior)`
        : EVENT_NAMES[index];
    return {
      id,
      name,
      categoryId: category.id,
      categoryName: category.name,
      startsAt,
      startsAtLocalDate: localDateString(startsAt),
      totalSeats: 390,
      blockedSeats: 2,
      issuedTickets,
      validTickets,
      seatFacts: this.buildSeatFacts(validTickets),
    };
  }

  private eventDate(offsetDays: number): Date {
    const date = new Date(this.today.getTime() + offsetDays * DAY_MS);
    date.setUTCHours(22, 0, 0, 0);
    return date;
  }

  private buildSeatFacts(validTickets: number): SeatFact[] {
    const simple = Math.min(validTickets, 372);
    const remainingAfterSimple = Math.max(0, validTickets - simple);
    const double = Math.min(remainingAfterSimple, 10);
    const wheelchair = Math.min(remainingAfterSimple - double, 8);
    return [
      { type: 'SIMPLES', registered: 372, occupied: simple, blocked: 2 },
      { type: 'DUPLO', registered: 10, occupied: double, blocked: 0 },
      { type: 'CADEIRANTE', registered: 8, occupied: wheelchair, blocked: 0 },
    ];
  }

  private buildAttendances(people: DemoPerson[]): AttendanceFact[] {
    const attendances: AttendanceFact[] = [];
    this.events.forEach((event, eventIndex) => {
      const start = (eventIndex * 17) % people.length;
      for (let offset = 0; offset < event.validTickets; offset += 1) {
        const person = people[(start + offset) % people.length];
        attendances.push({
          attendeeId: person.id,
          eventId: event.id,
          eventStartsAt: event.startsAt,
          ageAtEvent: ageAt(event.startsAt, person.birthDate),
          neighborhood: person.neighborhood,
          postalCode: person.postalCode,
          disabilityTypes: person.disabilityTypes,
        });
      }
    });
    return attendances;
  }
}

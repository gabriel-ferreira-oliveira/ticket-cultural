import type { DisabilityType, TipoAssento } from '@repo/utils';

export interface SeatFact {
  type: TipoAssento;
  registered: number;
  occupied: number;
  blocked: number;
}

export interface EventFact {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  startsAt: Date;
  startsAtLocalDate: string;
  totalSeats: number;
  blockedSeats: number;
  issuedTickets: number;
  validTickets: number;
  seatFacts: SeatFact[];
}

export interface AttendanceFact {
  attendeeId: string;
  eventId: string;
  eventStartsAt: Date;
  ageAtEvent: number | null;
  neighborhood: string | null;
  postalCode: string | null;
  disabilityTypes: DisabilityType[];
}

export interface RetentionFact {
  personId: string;
  eventId: string;
  eventStartsAt: Date;
}

export interface DashboardSnapshot {
  events: EventFact[];
  attendances: AttendanceFact[];
  retentionHistory: RetentionFact[];
}

export interface RetentionWindow {
  value: number;
  unit: 'DAY' | 'MONTH' | 'YEAR';
}

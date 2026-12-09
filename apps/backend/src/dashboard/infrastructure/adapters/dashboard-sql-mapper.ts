import type { DisabilityType, TipoAssento } from '@repo/utils';
import { ageAt } from '../../domain/age-band';
import { localDateString, parseIsoDate } from '../../domain/date-range';
import type {
  AttendanceFact,
  EventFact,
  RetentionFact,
  SeatFact,
} from '../../domain/facts';

export const FALLBACK_CATEGORY_ID = 'sem-categoria';
export const FALLBACK_CATEGORY_NAME = 'Sem categoria';

const SEAT_TYPES: readonly TipoAssento[] = ['SIMPLES', 'DUPLO', 'CADEIRANTE'];
const ISO_DATE_PREFIX = /^\d{4}-\d{2}-\d{2}/;

export interface RawEventRow {
  id: string;
  titulo: string;
  data_horario_inicio: Date | string;
  organizador_id: string | null;
  organizador_nome: string | null;
}

export interface RawSeatCountRow {
  tipo: TipoAssento;
  total: number | string;
}

export interface RawEventSeatCountRow {
  evento_id: string;
  tipo: TipoAssento;
  total: number | string;
}

export interface RawEventTicketTotalsRow {
  evento_id: string;
  issued_tickets: number | string;
  valid_tickets: number | string;
}

export interface RawAttendanceRow {
  evento_id: string;
  espectador_id: number;
  dependente_id: number | null;
  titular_deleted_at: Date | string | null;
  titular_birth_date: Date | string | null;
  titular_neighborhood: string | null;
  titular_postal_code: string | null;
  titular_has_disability: boolean | null;
  titular_disability_description: string | null;
  dependente_deleted_at: Date | string | null;
  dependente_birth_date: Date | string | null;
  dependente_has_disability: boolean | null;
  dependente_disability_description: string | null;
}

export interface RawRetentionRow {
  person_kind: 'ESPECTADOR' | 'DEPENDENTE';
  person_id: number;
  evento_id: string;
  data_horario_inicio: Date | string;
}

export function titularAttendeeId(espectadorId: number): string {
  return `espectador:${espectadorId}`;
}

export function dependenteAttendeeId(dependenteId: number): string {
  return `dependente:${dependenteId}`;
}

export function normalizeNullableText(
  value: string | null | undefined,
): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function mapDisabilityTypes(
  hasDisability: boolean | null | undefined,
  description: string | null | undefined,
): DisabilityType[] {
  if (hasDisability === false) {
    return [];
  }

  const normalized = normalizeDescription(description);
  if (!normalized) {
    return hasDisability === true ? ['OUTRA'] : [];
  }

  if (normalized.includes('visual')) {
    return ['VISUAL'];
  }
  if (normalized.includes('auditiv')) {
    return ['AUDITIVA'];
  }
  if (
    normalized.includes('fisic') ||
    normalized.includes('mobilidade') ||
    normalized.includes('cadeirante')
  ) {
    return ['MOBILIDADE_REDUZIDA'];
  }
  return ['OUTRA'];
}

export function computeAgeAtEvent(
  eventLocalDate: string,
  birthDate: Date | string | null | undefined,
): number | null {
  const birthIso = toIsoDate(birthDate);
  if (!birthIso) {
    return null;
  }

  try {
    const eventDay = parseIsoDate(eventLocalDate);
    const birthDay = parseIsoDate(birthIso);
    if (birthDay.getTime() > eventDay.getTime()) {
      return null;
    }
    return ageAt(eventDay, birthDay);
  } catch {
    return null;
  }
}

export function buildEventFacts(params: {
  events: RawEventRow[];
  registeredSeats: RawSeatCountRow[];
  blockedSeats: RawEventSeatCountRow[];
  occupiedSeats: RawEventSeatCountRow[];
  ticketTotals: RawEventTicketTotalsRow[];
}): EventFact[] {
  const registeredByType = toSeatTypeMap(params.registeredSeats);
  const blockedByEvent = toEventSeatMap(params.blockedSeats);
  const occupiedByEvent = toEventSeatMap(params.occupiedSeats);
  const totalsByEvent = new Map(
    params.ticketTotals.map((row) => [
      row.evento_id,
      {
        issuedTickets: Number(row.issued_tickets),
        validTickets: Number(row.valid_tickets),
      },
    ]),
  );

  return params.events.map((row) => {
    const startsAt = toDate(row.data_horario_inicio);
    const blockedMap = blockedByEvent.get(row.id);
    const occupiedMap = occupiedByEvent.get(row.id);
    const totals = totalsByEvent.get(row.id) ?? {
      issuedTickets: 0,
      validTickets: 0,
    };
    const seatFacts = buildSeatFacts(registeredByType, blockedMap, occupiedMap);
    const totalSeats = seatFacts.reduce(
      (sum, seat) => sum + seat.registered,
      0,
    );
    const blockedSeats = seatFacts.reduce((sum, seat) => sum + seat.blocked, 0);

    return {
      id: row.id,
      name: row.titulo,
      categoryId:
        normalizeNullableText(row.organizador_id) ?? FALLBACK_CATEGORY_ID,
      categoryName:
        normalizeNullableText(row.organizador_nome) ?? FALLBACK_CATEGORY_NAME,
      startsAt,
      startsAtLocalDate: localDateString(startsAt),
      totalSeats,
      blockedSeats,
      issuedTickets: totals.issuedTickets,
      validTickets: totals.validTickets,
      seatFacts,
    };
  });
}

export function buildAttendanceFacts(
  rows: RawAttendanceRow[],
  eventsById: ReadonlyMap<string, EventFact>,
): AttendanceFact[] {
  const attendances: AttendanceFact[] = [];

  for (const row of rows) {
    const event = eventsById.get(row.evento_id);
    if (!event) {
      continue;
    }

    const titularActive = row.titular_deleted_at === null;
    const neighborhood = titularActive
      ? normalizeNullableText(row.titular_neighborhood)
      : null;
    const postalCode = titularActive
      ? normalizeNullableText(row.titular_postal_code)
      : null;

    if (row.dependente_id !== null) {
      const dependenteActive = row.dependente_deleted_at === null;
      attendances.push({
        attendeeId: dependenteAttendeeId(row.dependente_id),
        eventId: event.id,
        eventStartsAt: event.startsAt,
        ageAtEvent: dependenteActive
          ? computeAgeAtEvent(
              event.startsAtLocalDate,
              row.dependente_birth_date,
            )
          : null,
        neighborhood,
        postalCode,
        disabilityTypes: dependenteActive
          ? mapDisabilityTypes(
              row.dependente_has_disability,
              row.dependente_disability_description,
            )
          : [],
      });
      continue;
    }

    attendances.push({
      attendeeId: titularAttendeeId(row.espectador_id),
      eventId: event.id,
      eventStartsAt: event.startsAt,
      ageAtEvent: titularActive
        ? computeAgeAtEvent(event.startsAtLocalDate, row.titular_birth_date)
        : null,
      neighborhood,
      postalCode,
      disabilityTypes: titularActive
        ? mapDisabilityTypes(
            row.titular_has_disability,
            row.titular_disability_description,
          )
        : [],
    });
  }

  return attendances;
}

export function buildRetentionFacts(rows: RawRetentionRow[]): RetentionFact[] {
  return rows.map((row) => ({
    personId:
      row.person_kind === 'DEPENDENTE'
        ? dependenteAttendeeId(row.person_id)
        : titularAttendeeId(row.person_id),
    eventId: row.evento_id,
    eventStartsAt: toDate(row.data_horario_inicio),
  }));
}

function buildSeatFacts(
  registeredByType: ReadonlyMap<TipoAssento, number>,
  blockedByType?: ReadonlyMap<TipoAssento, number>,
  occupiedByType?: ReadonlyMap<TipoAssento, number>,
): SeatFact[] {
  return SEAT_TYPES.map((type) => ({
    type,
    registered: registeredByType.get(type) ?? 0,
    occupied: occupiedByType?.get(type) ?? 0,
    blocked: blockedByType?.get(type) ?? 0,
  }));
}

function toSeatTypeMap(rows: RawSeatCountRow[]): Map<TipoAssento, number> {
  const counts = new Map<TipoAssento, number>();
  for (const row of rows) {
    counts.set(row.tipo, Number(row.total));
  }
  return counts;
}

function toEventSeatMap(
  rows: RawEventSeatCountRow[],
): Map<string, Map<TipoAssento, number>> {
  const byEvent = new Map<string, Map<TipoAssento, number>>();
  for (const row of rows) {
    let counts = byEvent.get(row.evento_id);
    if (!counts) {
      counts = new Map<TipoAssento, number>();
      byEvent.set(row.evento_id, counts);
    }
    counts.set(row.tipo, Number(row.total));
  }
  return byEvent;
}

function normalizeDescription(value: string | null | undefined): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function toIsoDate(value: Date | string | null | undefined): string | null {
  if (value == null) {
    return null;
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? null
      : value.toISOString().slice(0, 10);
  }
  const match = ISO_DATE_PREFIX.exec(value.trim());
  return match ? match[0] : null;
}

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

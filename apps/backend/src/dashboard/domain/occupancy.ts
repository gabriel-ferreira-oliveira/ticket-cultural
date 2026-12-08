import type { AgeBand, EventOccupancy } from '@repo/utils';
import type { EventFact } from './facts';

export function round1(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

export function netCapacity(totalSeats: number, blockedSeats: number): number {
  const capacity = totalSeats - blockedSeats;
  if (capacity < 0) {
    throw new RangeError('Assentos bloqueados excedem o total do teatro');
  }
  return capacity;
}

export function occupancyRate(
  validTickets: number,
  capacity: number,
): number | null {
  if (capacity === 0) {
    return null;
  }
  if (validTickets > capacity) {
    throw new RangeError('Ingressos válidos excedem a capacidade líquida');
  }
  return round1((validTickets / capacity) * 100);
}

export function aggregateOccupancy(
  items: { validTickets: number; netCapacity: number }[],
): number | null {
  const valid = items.reduce((sum, item) => sum + item.validTickets, 0);
  const capacity = items.reduce((sum, item) => sum + item.netCapacity, 0);
  return occupancyRate(valid, capacity);
}

export function isPartial(event: EventFact, now: Date): boolean {
  return event.startsAt.getTime() > now.getTime();
}

export function eligibleEventIds(events: EventFact[], now: Date): Set<string> {
  const eligible = new Set<string>();
  for (const event of events) {
    if (!isPartial(event, now)) {
      eligible.add(event.id);
    }
  }
  return eligible;
}

export function toEventOccupancy(
  event: EventFact,
  predominantAgeBand: AgeBand | null,
  now: Date,
): EventOccupancy {
  const capacity = netCapacity(event.totalSeats, event.blockedSeats);
  return {
    eventId: event.id,
    name: event.name,
    startsAt: event.startsAt.toISOString(),
    categoryId: event.categoryId,
    categoryName: event.categoryName,
    netCapacity: capacity,
    blockedSeats: event.blockedSeats,
    issuedTickets: event.issuedTickets,
    validTickets: event.validTickets,
    occupancyRate: occupancyRate(event.validTickets, capacity),
    predominantAgeBand,
    isPartial: isPartial(event, now),
  };
}

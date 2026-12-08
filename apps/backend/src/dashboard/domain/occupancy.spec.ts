import {
  aggregateOccupancy,
  isPartial,
  netCapacity,
  occupancyRate,
  round1,
  toEventOccupancy,
} from './occupancy';
import type { EventFact } from './facts';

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
    seatFacts: [],
    ...overrides,
  };
}

describe('Ocupação', () => {
  it('calcula 32,5% para 126 válidos e capacidade líquida 388', () => {
    expect(netCapacity(390, 2)).toBe(388);
    expect(occupancyRate(126, 388)).toBe(32.5);
  });

  it('retorna nulo quando a capacidade é zero', () => {
    expect(occupancyRate(0, 0)).toBeNull();
  });

  it('rejeita válidos acima da capacidade e capacidade negativa', () => {
    expect(() => occupancyRate(389, 388)).toThrow(RangeError);
    expect(() => netCapacity(10, 11)).toThrow(RangeError);
  });

  it('usa média ponderada por capacidade', () => {
    expect(
      aggregateOccupancy([
        { validTickets: 100, netCapacity: 200 },
        { validTickets: 10, netCapacity: 100 },
      ]),
    ).toBe(36.7);
  });

  it('arredonda para uma casa, com meio para cima', () => {
    expect(round1(12.25)).toBe(12.3);
    expect(round1(12.24)).toBe(12.2);
  });

  it('marca evento futuro como parcial', () => {
    const now = new Date('2026-11-30T12:00:00Z');
    expect(isPartial(event(), now)).toBe(false);
    const future = event({
      startsAt: new Date('2026-12-16T22:00:00Z'),
      startsAtLocalDate: '2026-12-16',
      validTickets: 0,
    });
    expect(isPartial(future, now)).toBe(true);
    expect(toEventOccupancy(future, null, now).isPartial).toBe(true);
  });
});

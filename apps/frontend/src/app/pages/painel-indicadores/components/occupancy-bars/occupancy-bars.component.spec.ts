import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { OccupancyBarsComponent } from './occupancy-bars.component';

function event(
  id: string,
  startsAt: string,
  occupancyRate: number,
): {
  eventId: string;
  name: string;
  startsAt: string;
  categoryId: string;
  categoryName: string;
  netCapacity: number;
  blockedSeats: number;
  issuedTickets: number;
  validTickets: number;
  occupancyRate: number;
  predominantAgeBand: 'AGE_18_29';
  isPartial: boolean;
} {
  return {
    eventId: id,
    name: `Evento ${id}`,
    startsAt,
    categoryId: 'c1',
    categoryName: 'Música',
    netCapacity: 388,
    blockedSeats: 2,
    issuedTickets: 126,
    validTickets: 126,
    occupancyRate,
    predominantAgeBand: 'AGE_18_29',
    isPartial: false,
  };
}

describe('OccupancyBarsComponent', () => {
  let fixture: ComponentFixture<OccupancyBarsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OccupancyBarsComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(OccupancyBarsComponent);
  });

  it('ordena do evento mais recente para o mais antigo', () => {
    fixture.componentRef.setInput('events', [
      event('a', '2026-06-19T22:00:00Z', 32.5),
      event('b', '2026-11-22T22:00:00Z', 77.3),
      event('c', '2026-10-05T22:00:00Z', 54.1),
    ]);
    fixture.detectChanges();
    const names = [...fixture.nativeElement.querySelectorAll('.occupancy-row__name')]
      .map((node) => (node as HTMLElement).textContent?.trim());
    expect(names[0]).toContain('Evento b');
    expect(names[1]).toContain('Evento c');
    expect(names[2]).toContain('Evento a');
  });

  it('limita a lista ao número informado', () => {
    fixture.componentRef.setInput('events', [
      event('a', '2026-12-10T22:00:00Z', 10),
      event('b', '2026-12-09T22:00:00Z', 20),
      event('c', '2026-12-08T22:00:00Z', 30),
    ]);
    fixture.componentRef.setInput('limit', 2);
    fixture.detectChanges();
    const rows = fixture.nativeElement.querySelectorAll('.occupancy-row');
    expect(rows).toHaveLength(2);
  });

  it('emite o id do evento selecionado', () => {
    const spy = vi.fn();
    fixture.componentInstance.eventSelected.subscribe(spy);
    fixture.componentInstance.select('e-123');
    expect(spy).toHaveBeenCalledWith('e-123');
  });
});

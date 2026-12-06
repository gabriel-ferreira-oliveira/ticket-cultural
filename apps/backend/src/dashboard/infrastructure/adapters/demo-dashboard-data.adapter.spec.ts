import { parseIsoDate } from '../../domain/date-range';
import { DemoDashboardDataAdapter } from './demo-dashboard-data.adapter';

const clock = {
  now: () => new Date('2026-11-30T15:00:00Z'),
  todayLocal: () => parseIsoDate('2026-11-30'),
};

describe('DemoDashboardDataAdapter', () => {
  const adapter = new DemoDashboardDataAdapter(clock);

  it('devolve 14 eventos do período sem o evento futuro fora do período', async () => {
    const snapshot = await adapter.loadSnapshot({
      range: { start: '2026-05-30', end: '2026-11-30' },
    });
    expect(snapshot.events).toHaveLength(14);
    expect(snapshot.events.every((event) => event.id !== 'e-future')).toBe(
      true,
    );
    expect(
      snapshot.attendances.filter(
        (attendance) => attendance.eventId === 'e-current-0',
      ),
    ).toHaveLength(126);
  });

  it('inclui o evento futuro como parcial quando o período o alcança', async () => {
    const snapshot = await adapter.loadSnapshot({
      range: { start: '2026-05-30', end: '2026-12-20' },
    });
    const future = snapshot.events.find((event) => event.id === 'e-future');
    expect(snapshot.events).toHaveLength(15);
    expect(future).toBeDefined();
    expect(future?.name).toContain('em breve');
  });

  it('devolve os eventos do ano anterior sem o evento futuro', async () => {
    const snapshot = await adapter.loadSnapshot({
      range: { start: '2025-05-30', end: '2025-11-30' },
    });
    expect(snapshot.events).toHaveLength(14);
    expect(
      snapshot.events.every((event) => event.name.includes('ano anterior')),
    ).toBe(true);
  });

  it('filtra por categoria', async () => {
    const snapshot = await adapter.loadSnapshot({
      range: { start: '2026-05-30', end: '2026-11-30' },
      categoryIds: ['c1'],
    });
    expect(snapshot.events.every((event) => event.categoryId === 'c1')).toBe(
      true,
    );
    expect(snapshot.events.length).toBeGreaterThan(0);
  });

  it('mantém nome e categoria coerentes para cada evento', async () => {
    const snapshot = await adapter.loadSnapshot({
      range: { start: '2026-05-30', end: '2026-11-30' },
    });
    const byName = new Map(
      snapshot.events.map((event) => [event.name, event.categoryName]),
    );
    expect(byName.get('Cinema comentado')).toBe('Cinema');
    expect(byName.get('Noite de jazz')).toBe('Música');
    expect(byName.get('Mostra de cinema')).toBe('Cinema');
    expect(byName.get('Peça de outono')).toBe('Teatro');
  });

  it('é determinístico e mantém grupos pequenos para a proteção', async () => {
    const first = await adapter.loadSnapshot({
      range: { start: '2026-05-30', end: '2026-11-30' },
    });
    const second = await adapter.loadSnapshot({
      range: { start: '2026-05-30', end: '2026-11-30' },
    });
    expect(first.events.map((event) => event.id)).toEqual(
      second.events.map((event) => event.id),
    );
    const smallGroup = first.attendances.filter(
      (attendance) =>
        attendance.eventId === 'e-current-0' &&
        attendance.neighborhood === 'Setor Marista',
    );
    expect(smallGroup).toHaveLength(3);
  });
});

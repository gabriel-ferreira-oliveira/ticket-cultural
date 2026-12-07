import { DASHBOARD_PERMISSIONS } from '@repo/utils';
import { GetEventDetailUseCase } from './get-event-detail.use-case';
import { ListEventsUseCase } from './list-events.use-case';
import {
  actorWith,
  expectBusinessError,
  FixedClock,
  InMemoryAccessLog,
  InMemoryDashboardData,
} from '../testing/fakes';
import { makeAttendance, makeEvent, makeSnapshot } from '../testing/fixtures';

const filter = { preset: 'SIX_MONTHS' as const };

describe('ListEventsUseCase', () => {
  function build() {
    const events = [
      makeEvent({ id: 'e1', startsAt: new Date('2026-11-18T22:00:00Z') }),
      makeEvent({
        id: 'e2',
        name: 'Sarau',
        startsAt: new Date('2026-10-10T22:00:00Z'),
        startsAtLocalDate: '2026-10-10',
      }),
      makeEvent({
        id: 'e3',
        name: 'Teatro infantil',
        startsAt: new Date('2026-09-10T22:00:00Z'),
        startsAtLocalDate: '2026-09-10',
      }),
    ];
    const attendances = events.map((event, index) =>
      makeAttendance({
        attendeeId: `p${index}`,
        eventId: event.id,
        eventStartsAt: event.startsAt,
      }),
    );
    return new ListEventsUseCase({
      data: new InMemoryDashboardData(() => makeSnapshot(events, attendances)),
      accessLog: new InMemoryAccessLog(),
      clock: new FixedClock(),
    });
  }

  it('ordena por data decrescente e pagina de 20 em 20', async () => {
    const result = await build().execute({
      actor: actorWith(DASHBOARD_PERMISSIONS.READ),
      filter,
      pageSize: 2,
    });
    expect(result.total).toBe(3);
    expect(result.items).toHaveLength(2);
    expect(result.items[0].eventId).toBe('e1');
    expect(result.limit).toBe(2);
  });

  it('devolve lista vazia quando o filtro não encontra eventos', async () => {
    const result = await build().execute({
      actor: actorWith(DASHBOARD_PERMISSIONS.READ),
      filter: { ...filter, categoryIds: ['c2'] },
    });
    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
  });

  it('rejeita período inválido', async () => {
    await expectBusinessError(
      build().execute({
        actor: actorWith(DASHBOARD_PERMISSIONS.READ),
        filter: {
          preset: 'CUSTOM',
          startDate: '2026-11-30',
          endDate: '2026-11-01',
        },
      }),
      'DASHBOARD_INVALID_PERIOD',
    );
  });
});

describe('GetEventDetailUseCase', () => {
  it('devolve o detalhe do evento', async () => {
    const useCase = new GetEventDetailUseCase({
      data: new InMemoryDashboardData(() => makeSnapshot()),
      accessLog: new InMemoryAccessLog(),
      clock: new FixedClock(),
    });
    const result = await useCase.execute({
      actor: actorWith(DASHBOARD_PERMISSIONS.READ),
      eventId: 'e1',
      filter,
    });
    expect(result).toMatchObject({
      eventId: 'e1',
      netCapacity: 388,
      occupancyRate: 32.5,
    });
  });

  it('devolve 404 quando o evento não existe', async () => {
    const useCase = new GetEventDetailUseCase({
      data: new InMemoryDashboardData(() => makeSnapshot()),
      accessLog: new InMemoryAccessLog(),
      clock: new FixedClock(),
    });
    await expectBusinessError(
      useCase.execute({
        actor: actorWith(DASHBOARD_PERMISSIONS.READ),
        eventId: 'inexistente',
        filter,
      }),
      'RESOURCE_NOT_FOUND',
    );
  });
});

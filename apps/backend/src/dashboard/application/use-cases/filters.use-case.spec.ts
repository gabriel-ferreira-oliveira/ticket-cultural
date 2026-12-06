import { DASHBOARD_PERMISSIONS } from '@repo/utils';
import { GetDashboardFiltersUseCase } from './get-dashboard-filters.use-case';
import {
  actorWith,
  expectBusinessError,
  FixedClock,
  InMemoryAccessLog,
  InMemoryDashboardData,
} from '../testing/fakes';
import { makeAttendance, makeEvent, makeSnapshot } from '../testing/fixtures';

describe('GetDashboardFiltersUseCase', () => {
  it('lista categorias, bairros e CEPs únicos e ordenados', async () => {
    const events = [
      makeEvent({ id: 'e1', categoryId: 'c1', categoryName: 'Música' }),
      makeEvent({ id: 'e2', categoryId: 'c2', categoryName: 'Teatro' }),
    ];
    const attendances = [
      makeAttendance({
        attendeeId: 'p1',
        eventId: 'e1',
        neighborhood: 'Centro',
        postalCode: '29010',
      }),
      makeAttendance({
        attendeeId: 'p2',
        eventId: 'e1',
        neighborhood: 'Centro',
        postalCode: '29010',
      }),
      makeAttendance({
        attendeeId: 'p3',
        eventId: 'e2',
        neighborhood: 'Jardim América',
        postalCode: '29020',
      }),
    ];
    const useCase = new GetDashboardFiltersUseCase({
      data: new InMemoryDashboardData(() => makeSnapshot(events, attendances)),
      accessLog: new InMemoryAccessLog(),
      clock: new FixedClock(),
    });
    const result = await useCase.execute({
      actor: actorWith(DASHBOARD_PERMISSIONS.READ),
    });
    expect(result.categories).toEqual([
      { id: 'c1', name: 'Música' },
      { id: 'c2', name: 'Teatro' },
    ]);
    expect(result.neighborhoods).toEqual(['Centro', 'Jardim América']);
    expect(result.postalCodes).toEqual(['29010', '29020']);
  });

  it('nega acesso sem dashboard:read', async () => {
    const useCase = new GetDashboardFiltersUseCase({
      data: new InMemoryDashboardData(() => makeSnapshot()),
      accessLog: new InMemoryAccessLog(),
      clock: new FixedClock(),
    });
    await expectBusinessError(
      useCase.execute({ actor: actorWith() }),
      'DASHBOARD_ACCESS_DENIED',
    );
  });
});

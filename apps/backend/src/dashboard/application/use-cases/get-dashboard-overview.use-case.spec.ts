import { DASHBOARD_PERMISSIONS } from '@repo/utils';
import { GetDashboardOverviewUseCase } from './get-dashboard-overview.use-case';
import {
  actorWith,
  expectBusinessError,
  FixedClock,
  InMemoryAccessLog,
  InMemoryDashboardData,
  InMemoryDashboardSettings,
} from '../testing/fakes';
import { makeAttendance, makeEvent, makeSnapshot } from '../testing/fixtures';

function build(snapshot = makeSnapshot()) {
  const data = new InMemoryDashboardData(() => snapshot);
  const settings = new InMemoryDashboardSettings();
  const accessLog = new InMemoryAccessLog();
  const clock = new FixedClock();
  const useCase = new GetDashboardOverviewUseCase({
    data,
    settings,
    accessLog,
    clock,
  });
  return { useCase, data, accessLog, settings };
}

function input(
  actor = actorWith(DASHBOARD_PERMISSIONS.READ),
  overrides: Partial<
    Parameters<GetDashboardOverviewUseCase['execute']>[0]
  > = {},
) {
  return {
    actor,
    filter: { preset: 'SIX_MONTHS' as const },
    trigger: 'OPEN' as const,
    comparePreviousYear: false,
    ...overrides,
  };
}

describe('GetDashboardOverviewUseCase', () => {
  it('nega Funcionário, grava DENIED e não consulta dados', async () => {
    const { useCase, data, accessLog } = build();
    await expectBusinessError(
      useCase.execute(input(actorWith())),
      'DASHBOARD_ACCESS_DENIED',
    );
    expect(data.calls).toHaveLength(0);
    expect(accessLog.entries).toHaveLength(1);
    expect(accessLog.entries[0]).toMatchObject({
      userId: 'user-1',
      action: 'VIEW',
      outcome: 'DENIED',
    });
  });

  it('calcula 32,5% e registra a consulta', async () => {
    const { useCase, data, accessLog } = build();
    const overview = await useCase.execute(input());
    expect(overview.kpis.averageOccupancyRate).toBe(32.5);
    expect(data.calls).toHaveLength(1);
    expect(accessLog.entries[0]).toMatchObject({
      action: 'VIEW',
      outcome: 'SUCCESS',
    });
  });

  it('registra REFRESH ao atualizar', async () => {
    const { useCase, accessLog } = build();
    await useCase.execute(input(undefined, { trigger: 'REFRESH' }));
    expect(accessLog.entries[0].action).toBe('REFRESH');
  });

  it('rejeita período personalizado inválido sem consultar dados', async () => {
    const { useCase, data } = build();
    await expectBusinessError(
      useCase.execute(
        input(undefined, {
          filter: {
            preset: 'CUSTOM',
            startDate: '2026-11-30',
            endDate: '2026-11-01',
          },
        }),
      ),
      'DASHBOARD_INVALID_PERIOD',
    );
    expect(data.calls).toHaveLength(0);
  });

  it('converte falha da fonte em DASHBOARD_DATA_LOAD_FAILED', async () => {
    const data = new InMemoryDashboardData(() => {
      throw new Error('banco indisponível');
    });
    const accessLog = new InMemoryAccessLog();
    const useCase = new GetDashboardOverviewUseCase({
      data,
      settings: new InMemoryDashboardSettings(),
      accessLog,
      clock: new FixedClock(),
    });
    await expectBusinessError(
      useCase.execute(input()),
      'DASHBOARD_DATA_LOAD_FAILED',
    );
    expect(accessLog.entries[0]).toMatchObject({
      outcome: 'FAILED',
      errorCode: 'DASHBOARD_DATA_LOAD_FAILED',
    });
    expect(accessLog.entries[0].correlationId).toBeTruthy();
  });

  it('não bloqueia a resposta quando o log falha', async () => {
    const { useCase, accessLog } = build();
    accessLog.failNext = true;
    await expect(useCase.execute(input())).resolves.toBeDefined();
  });

  it('rejeita comparação com ano anterior sem dados', async () => {
    const data = new InMemoryDashboardData((query) =>
      query.range.start.startsWith('2025')
        ? makeSnapshot([], [])
        : makeSnapshot(),
    );
    const useCase = new GetDashboardOverviewUseCase({
      data,
      settings: new InMemoryDashboardSettings(),
      accessLog: new InMemoryAccessLog(),
      clock: new FixedClock(),
    });
    await expectBusinessError(
      useCase.execute(input(undefined, { comparePreviousYear: true })),
      'DASHBOARD_NO_PRIOR_YEAR_DATA',
    );
  });

  it('devolve tendência do ano anterior quando há dados', async () => {
    const previous = makeEvent({
      id: 'e0',
      startsAt: new Date('2025-11-10T22:00:00Z'),
      startsAtLocalDate: '2025-11-10',
      validTickets: 100,
    });
    const data = new InMemoryDashboardData((query) =>
      query.range.start.startsWith('2025')
        ? makeSnapshot(
            [previous],
            [
              makeAttendance({
                attendeeId: 'p0',
                eventId: 'e0',
                eventStartsAt: previous.startsAt,
              }),
            ],
          )
        : makeSnapshot(),
    );
    const useCase = new GetDashboardOverviewUseCase({
      data,
      settings: new InMemoryDashboardSettings(),
      accessLog: new InMemoryAccessLog(),
      clock: new FixedClock(),
    });
    const overview = await useCase.execute(
      input(undefined, { comparePreviousYear: true }),
    );
    expect(overview.previousYearTrend).toHaveLength(1);
  });
});

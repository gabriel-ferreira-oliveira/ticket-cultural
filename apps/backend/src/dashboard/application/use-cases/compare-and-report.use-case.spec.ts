import { DASHBOARD_PERMISSIONS, type ComparisonRequest } from '@repo/utils';
import { CompareUseCase } from './compare.use-case';
import { GenerateReportUseCase } from './generate-report.use-case';
import {
  actorWith,
  expectBusinessError,
  FixedClock,
  InMemoryAccessLog,
  InMemoryDashboardData,
  InMemoryDashboardSettings,
  RecordingReportGenerator,
} from '../testing/fakes';
import { makeAttendance, makeEvent, makeSnapshot } from '../testing/fixtures';

const filter = { preset: 'SIX_MONTHS' as const };

function eventsSnapshot() {
  const events = [
    makeEvent({ id: 'e1', categoryId: 'c1', categoryName: 'Música' }),
    makeEvent({
      id: 'e2',
      name: 'Sarau',
      categoryId: 'c2',
      categoryName: 'Literatura',
      startsAt: new Date('2026-10-10T22:00:00Z'),
      startsAtLocalDate: '2026-10-10',
    }),
  ];
  const attendances = events.map((event, index) =>
    makeAttendance({
      attendeeId: `p${index}`,
      eventId: event.id,
      eventStartsAt: event.startsAt,
    }),
  );
  return makeSnapshot(events, attendances);
}

function compareUseCase() {
  return new CompareUseCase({
    data: new InMemoryDashboardData(() => eventsSnapshot()),
    accessLog: new InMemoryAccessLog(),
    clock: new FixedClock(),
  });
}

describe('CompareUseCase', () => {
  const twoEvents: ComparisonRequest = {
    kind: 'EVENTS',
    items: [{ id: 'e1' }, { id: 'e2' }],
  };

  it('rejeita menos de dois itens', async () => {
    await expectBusinessError(
      compareUseCase().execute({
        actor: actorWith(DASHBOARD_PERMISSIONS.READ),
        filter,
        request: { kind: 'EVENTS', items: [{ id: 'e1' }] },
      }),
      'DASHBOARD_COMPARISON_INVALID_SELECTION',
    );
  });

  it('rejeita mais de cinco itens', async () => {
    const items = Array.from({ length: 6 }, (_, i) => ({ id: `e${i}` }));
    await expectBusinessError(
      compareUseCase().execute({
        actor: actorWith(DASHBOARD_PERMISSIONS.READ),
        filter,
        request: { kind: 'EVENTS', items },
      }),
      'DASHBOARD_COMPARISON_INVALID_SELECTION',
    );
  });

  it('rejeita itens repetidos', async () => {
    await expectBusinessError(
      compareUseCase().execute({
        actor: actorWith(DASHBOARD_PERMISSIONS.READ),
        filter,
        request: { kind: 'EVENTS', items: [{ id: 'e1' }, { id: 'e1' }] },
      }),
      'DASHBOARD_COMPARISON_INVALID_SELECTION',
    );
  });

  it('compara eventos do mesmo tipo', async () => {
    const result = await compareUseCase().execute({
      actor: actorWith(DASHBOARD_PERMISSIONS.READ),
      filter,
      request: twoEvents,
    });
    expect(result.kind).toBe('EVENTS');
    expect(result.items.map((item) => item.label)).toEqual([
      'Concerto de câmara',
      'Sarau',
    ]);
  });

  it('compara períodos carregando cada intervalo', async () => {
    const useCase = new CompareUseCase({
      data: new InMemoryDashboardData(() => eventsSnapshot()),
      accessLog: new InMemoryAccessLog(),
      clock: new FixedClock(),
    });
    const result = await useCase.execute({
      actor: actorWith(DASHBOARD_PERMISSIONS.READ),
      filter,
      request: {
        kind: 'PERIODS',
        items: [
          { startDate: '2026-10-01', endDate: '2026-10-31' },
          { startDate: '2026-11-01', endDate: '2026-11-30' },
        ],
      },
    });
    expect(result.kind).toBe('PERIODS');
    expect(result.items).toHaveLength(2);
  });
});

describe('GenerateReportUseCase', () => {
  function build(snapshot = eventsSnapshot()) {
    const data = new InMemoryDashboardData(() => snapshot);
    const settings = new InMemoryDashboardSettings();
    const accessLog = new InMemoryAccessLog();
    const reportGenerator = new RecordingReportGenerator();
    const useCase = new GenerateReportUseCase({
      data,
      settings,
      accessLog,
      reportGenerator,
      clock: new FixedClock(),
    });
    return { useCase, accessLog, reportGenerator };
  }

  const validRequest = {
    startDate: '2026-10-01',
    endDate: '2026-11-30',
  };

  it('exige o período do relatório', async () => {
    const { useCase } = build();
    await expectBusinessError(
      useCase.execute({
        actor: actorWith(DASHBOARD_PERMISSIONS.REPORT),
        request: { startDate: '', endDate: '' },
      }),
      'DASHBOARD_REPORT_PERIOD_REQUIRED',
    );
  });

  it('rejeita categoria e evento juntos', async () => {
    const { useCase } = build();
    await expectBusinessError(
      useCase.execute({
        actor: actorWith(DASHBOARD_PERMISSIONS.REPORT),
        request: { ...validRequest, categoryId: 'c1', eventId: 'e1' },
      }),
      'DASHBOARD_REPORT_PERIOD_REQUIRED',
    );
  });

  it('rejeita relatório sem dados', async () => {
    const { useCase } = build(makeSnapshot([], []));
    await expectBusinessError(
      useCase.execute({
        actor: actorWith(DASHBOARD_PERMISSIONS.REPORT),
        request: validRequest,
      }),
      'DASHBOARD_REPORT_INSUFFICIENT_DATA',
    );
  });

  it('gera relatório com eventos considerados e sem dado pessoal', async () => {
    const { useCase, reportGenerator } = build();
    const report = await useCase.execute({
      actor: actorWith(DASHBOARD_PERMISSIONS.REPORT),
      request: validRequest,
    });
    expect(report.eventsConsidered).toHaveLength(2);
    expect(reportGenerator.inputs).toHaveLength(1);
    expect(JSON.stringify(report)).not.toContain('p1');
    expect(JSON.stringify(report)).not.toContain('CPF');
  });

  it('inclui a comparação de períodos no relatório', async () => {
    const { useCase } = build();
    const report = await useCase.execute({
      actor: actorWith(DASHBOARD_PERMISSIONS.REPORT),
      request: {
        ...validRequest,
        comparePeriod: {
          startDate: '2026-08-01',
          endDate: '2026-09-30',
        },
      },
    });
    expect(
      report.sections.some(
        (section) => section.heading === 'Comparação de períodos',
      ),
    ).toBe(true);
  });

  it('nega relatório sem dashboard:report', async () => {
    const { useCase } = build();
    await expectBusinessError(
      useCase.execute({
        actor: actorWith(DASHBOARD_PERMISSIONS.READ),
        request: validRequest,
      }),
      'DASHBOARD_ACCESS_DENIED',
    );
  });
});

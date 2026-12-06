import type {
  AccessibilityIndicator,
  AgeDistribution,
  DashboardOverview,
  LocationDistribution,
  RetentionIndicator,
} from '@repo/utils';
import { buildAnalyticalReport, type ReportInput } from './report';

function input(overrides: Partial<ReportInput> = {}): ReportInput {
  const overview: DashboardOverview = {
    generatedAt: '2026-12-05T12:00:00.000Z',
    range: { start: '2026-06-05', end: '2026-12-05' },
    kpis: {
      averageOccupancyRate: 32.5,
      validTickets: 126,
      eventCount: 1,
      retentionRate: 50,
      peopleWithDisability: { value: 7, suppressed: false },
    },
    events: [
      {
        eventId: 'e1',
        name: 'Concerto de câmara',
        startsAt: '2026-11-18T22:00:00.000Z',
        categoryId: 'c1',
        categoryName: 'Música',
        netCapacity: 388,
        blockedSeats: 2,
        issuedTickets: 131,
        validTickets: 126,
        occupancyRate: 32.5,
        predominantAgeBand: 'AGE_45_59',
        isPartial: false,
      },
    ],
    trend: [],
    previousYearTrend: null,
    insufficientData: false,
  };
  const ageDistribution: AgeDistribution = {
    items: [
      { ageBand: 'AGE_45_59', count: { value: 6, suppressed: false } },
      { ageBand: 'AGE_18_29', count: { value: 5, suppressed: false } },
    ],
    predominantAgeBand: 'AGE_45_59',
    notInformed: { value: 0, suppressed: false },
  };
  const locationDistribution: LocationDistribution = {
    items: [
      {
        neighborhood: 'Centro',
        postalCode: '29010',
        count: { value: 6, suppressed: false },
      },
    ],
    notInformed: { value: 0, suppressed: false },
  };
  const accessibility: AccessibilityIndicator = {
    totalPeople: { value: 7, suppressed: false },
    byType: [
      { type: 'VISUAL', count: { value: 7, suppressed: false } },
      { type: 'AUDITIVA', count: { value: null, suppressed: true } },
    ],
  };
  const retention: RetentionIndicator = {
    rate: 50,
    baseSize: { value: 6, suppressed: false },
    returned: { value: null, suppressed: true },
    window: { value: 12, unit: 'MONTH' },
    mostFrequentAgeBand: 'AGE_45_59',
  };
  return {
    generatedAt: new Date('2026-12-05T12:00:00Z'),
    generatedBy: 'Administrador',
    parameters: {
      startDate: '2026-06-05',
      endDate: '2026-12-05',
      categoryId: null,
      eventId: null,
      comparePeriod: null,
    },
    overview,
    ageDistribution,
    locationDistribution,
    accessibility,
    retention,
    eventsConsidered: [{ id: 'e1', name: 'Concerto de câmara' }],
    ...overrides,
  };
}

describe('Relatório analítico', () => {
  it('gera seções, conclusões e aviso de revisão', () => {
    const report = buildAnalyticalReport(input());
    expect(report.title).toBe('Relatório analítico do painel de indicadores');
    expect(report.generatedBy).toBe('Administrador');
    expect(report.eventsConsidered).toEqual([
      { id: 'e1', name: 'Concerto de câmara' },
    ]);
    expect(report.sections.map((section) => section.heading)).toEqual([
      'Ocupação',
      'Perfil do público',
      'Acessibilidade',
      'Retenção',
    ]);
    expect(report.sections[0].body).toContain('32,5%');
    expect(report.sections[1].body).toContain('45 a 59 anos');
    expect(report.sections[2].body).toContain('menos de 5');
    expect(report.conclusions.length).toBeGreaterThan(0);
    expect(report.reviewNotice).toContain('Apoio à decisão');
  });

  it('inclui a comparação de períodos com os valores dos dois recortes', () => {
    const base = input();
    const report = buildAnalyticalReport({
      ...base,
      parameters: {
        ...base.parameters,
        comparePeriod: { startDate: '2025-06-05', endDate: '2025-12-05' },
      },
      comparisonOverview: {
        ...base.overview,
        kpis: {
          ...base.overview.kpis,
          averageOccupancyRate: 50,
        },
      },
    });
    const section = report.sections.find(
      (item) => item.heading === 'Comparação de períodos',
    );
    expect(section?.body).toContain('Período comparado');
    expect(section?.body).toContain('50,0%');
  });

  it('declara dados insuficientes sem inventar conclusões', () => {
    const base = input();
    const report = buildAnalyticalReport({
      ...base,
      overview: {
        ...base.overview,
        insufficientData: true,
        kpis: { ...base.overview.kpis, averageOccupancyRate: null },
      },
    });
    expect(report.conclusions[0]).toContain('Não há dados suficientes');
  });
});

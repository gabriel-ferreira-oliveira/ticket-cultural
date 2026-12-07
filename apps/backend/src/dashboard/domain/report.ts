import type {
  AccessibilityIndicator,
  AgeBand,
  AgeDistribution,
  AnalyticalReport,
  DashboardOverview,
  DisabilityType,
  LocationDistribution,
  ProtectedCount,
  RetentionIndicator,
} from '@repo/utils';

const AGE_BAND_LABELS: Record<AgeBand, string> = {
  AGE_0_12: '0 a 12 anos',
  AGE_13_17: '13 a 17 anos',
  AGE_18_29: '18 a 29 anos',
  AGE_30_44: '30 a 44 anos',
  AGE_45_59: '45 a 59 anos',
  AGE_60_PLUS: '60 anos ou mais',
};

const DISABILITY_LABELS: Record<DisabilityType, string> = {
  VISUAL: 'Visual',
  AUDITIVA: 'Auditiva',
  MOBILIDADE_REDUZIDA: 'Mobilidade reduzida',
  OUTRA: 'Outra',
};

const REVIEW_NOTICE =
  'Apoio à decisão: revise o conteúdo e evite conclusões discriminatórias sobre o perfil do público.';

export interface ReportInput {
  generatedAt: Date;
  generatedBy: string;
  parameters: AnalyticalReport['parameters'];
  overview: DashboardOverview;
  comparisonOverview?: DashboardOverview;
  ageDistribution: AgeDistribution;
  locationDistribution: LocationDistribution;
  accessibility: AccessibilityIndicator;
  retention: RetentionIndicator;
  eventsConsidered: { id: string; name: string }[];
}

function formatPercent(value: number | null): string {
  return value === null
    ? 'não disponível'
    : `${value.toFixed(1).replace('.', ',')}%`;
}

function formatProtected(value: ProtectedCount): string {
  if (!value.suppressed) {
    return String(value.value ?? 0);
  }
  return value.reason === 'COMPLEMENTARY' ? 'valor suprimido' : 'menos de 5';
}

function formatWindow(window: RetentionIndicator['window']): string {
  const unit =
    window.unit === 'DAY'
      ? window.value === 1
        ? 'dia'
        : 'dias'
      : window.unit === 'MONTH'
        ? window.value === 1
          ? 'mês'
          : 'meses'
        : window.value === 1
          ? 'ano'
          : 'anos';
  return `${window.value} ${unit}`;
}

function visibleNeighborhoods(
  distribution: LocationDistribution,
): { label: string; value: number }[] {
  return distribution.items
    .filter(
      (item) =>
        item.count.value !== null &&
        item.count.value > 0 &&
        item.neighborhood !== 'NOT_INFORMED',
    )
    .slice(0, 3)
    .map((item) => ({
      label: item.postalCode
        ? `${item.neighborhood} (${item.postalCode})`
        : item.neighborhood,
      value: item.count.value ?? 0,
    }));
}

function buildOccupancySection(input: ReportInput): string {
  const { overview } = input;
  const eligible = overview.events.filter((event) => !event.isPartial);
  const lines = [
    `Ocupação média ponderada: ${formatPercent(overview.kpis.averageOccupancyRate)}.`,
    `Eventos considerados: ${overview.kpis.eventCount}.`,
    `Ingressos válidos: ${overview.kpis.validTickets}.`,
  ];
  const withRate = eligible.filter((event) => event.occupancyRate !== null);
  if (withRate.length > 0) {
    const highest = [...withRate].sort(
      (a, b) => (b.occupancyRate ?? 0) - (a.occupancyRate ?? 0),
    )[0];
    const lowest = [...withRate].sort(
      (a, b) => (a.occupancyRate ?? 0) - (b.occupancyRate ?? 0),
    )[0];
    lines.push(
      `Maior ocupação: ${highest.name}, ${formatPercent(highest.occupancyRate)}.`,
      `Menor ocupação: ${lowest.name}, ${formatPercent(lowest.occupancyRate)}.`,
    );
  }
  return lines.join(' ');
}

function buildProfileSection(input: ReportInput): string {
  const predominant = input.ageDistribution.predominantAgeBand;
  const neighborhoods = visibleNeighborhoods(input.locationDistribution);
  const parts = [
    predominant
      ? `Faixa etária predominante: ${AGE_BAND_LABELS[predominant]}.`
      : 'Não há faixa etária predominante com volume suficiente para divulgação.',
  ];
  if (neighborhoods.length > 0) {
    parts.push(
      `Bairros com mais público: ${neighborhoods
        .map((item) => `${item.label} (${item.value})`)
        .join(', ')}.`,
    );
  }
  parts.push(
    `Cadastros sem bairro ou CEP: ${formatProtected(input.locationDistribution.notInformed)}.`,
  );
  return parts.join(' ');
}

function buildAccessibilitySection(input: ReportInput): string {
  const visibleTypes = input.accessibility.byType.filter(
    (item) => item.count.suppressed || (item.count.value ?? 0) > 0,
  );
  const parts = [
    `Pessoas com deficiência atendidas: ${formatProtected(input.accessibility.totalPeople)}.`,
  ];
  if (visibleTypes.length > 0) {
    parts.push(
      `Distribuição por tipo: ${visibleTypes
        .map(
          (item) =>
            `${DISABILITY_LABELS[item.type]} (${formatProtected(item.count)})`,
        )
        .join(', ')}.`,
    );
  }
  return parts.join(' ');
}

function buildRetentionSection(input: ReportInput): string {
  const retention = input.retention;
  const parts = [
    `Taxa de retenção: ${formatPercent(retention.rate)}.`,
    `Base de pessoas: ${formatProtected(retention.baseSize)}.`,
    `Pessoas que retornaram: ${formatProtected(retention.returned)}.`,
    `Janela de retenção: ${formatWindow(retention.window)}.`,
  ];
  if (retention.mostFrequentAgeBand) {
    parts.push(
      `Faixa etária mais frequente entre quem retornou: ${AGE_BAND_LABELS[retention.mostFrequentAgeBand]}.`,
    );
  }
  return parts.join(' ');
}

function buildComparisonSection(input: ReportInput): string | null {
  if (!input.parameters.comparePeriod || !input.comparisonOverview) {
    return null;
  }
  const current = input.overview.kpis.averageOccupancyRate;
  const comparison = input.comparisonOverview.kpis.averageOccupancyRate;
  const difference =
    current !== null && comparison !== null
      ? `${(current - comparison).toFixed(1).replace('.', ',')} pontos percentuais`
      : 'diferença não disponível';
  return `Período principal (${input.parameters.startDate} a ${input.parameters.endDate}): ocupação média de ${formatPercent(current)}. Período comparado (${input.parameters.comparePeriod.startDate} a ${input.parameters.comparePeriod.endDate}): ocupação média de ${formatPercent(comparison)}. Diferença: ${difference}.`;
}

export function buildAnalyticalReport(input: ReportInput): AnalyticalReport {
  const sections: AnalyticalReport['sections'] = [
    { heading: 'Ocupação', body: buildOccupancySection(input) },
    { heading: 'Perfil do público', body: buildProfileSection(input) },
    { heading: 'Acessibilidade', body: buildAccessibilitySection(input) },
    { heading: 'Retenção', body: buildRetentionSection(input) },
  ];
  const comparison = buildComparisonSection(input);
  if (comparison) {
    sections.push({ heading: 'Comparação de períodos', body: comparison });
  }

  const conclusions: string[] = [];
  if (input.overview.insufficientData) {
    conclusions.push(
      'Não há dados suficientes para conclusões sobre o período informado.',
    );
  } else {
    conclusions.push(
      `A ocupação média ponderada do período foi de ${formatPercent(input.overview.kpis.averageOccupancyRate)}.`,
    );
    if (input.ageDistribution.predominantAgeBand) {
      conclusions.push(
        `A faixa etária predominante foi ${AGE_BAND_LABELS[input.ageDistribution.predominantAgeBand]}.`,
      );
    }
    conclusions.push(
      `A acessibilidade registrou ${formatProtected(input.accessibility.totalPeople)} pessoas com deficiência atendidas.`,
    );
    conclusions.push(
      `A taxa de retenção foi de ${formatPercent(input.retention.rate)} na janela de ${formatWindow(input.retention.window)}.`,
    );
    if (input.parameters.comparePeriod && input.comparisonOverview) {
      conclusions.push(
        `A ocupação média do período comparado foi de ${formatPercent(input.comparisonOverview.kpis.averageOccupancyRate)}.`,
      );
    }
  }
  conclusions.push(
    'Os resultados devem ser interpretados com cautela e revisados por uma pessoa responsável.',
  );

  return {
    title: 'Relatório analítico do painel de indicadores',
    generatedAt: input.generatedAt.toISOString(),
    generatedBy: input.generatedBy,
    parameters: input.parameters,
    eventsConsidered: input.eventsConsidered,
    sections,
    conclusions,
    reviewNotice: REVIEW_NOTICE,
  };
}

import type {
  AgeBand,
  DisabilityType,
  PeriodPreset,
} from '@repo/utils';

export const PERIOD_PRESETS_LABELS: {
  value: PeriodPreset;
  label: string;
}[] = [
  { value: 'ONE_MONTH', label: '1 mês' },
  { value: 'TWO_MONTHS', label: '2 meses' },
  { value: 'SIX_MONTHS', label: '6 meses' },
  { value: 'ONE_YEAR', label: '1 ano' },
  { value: 'CUSTOM', label: 'Personalizado' },
];

export const AGE_BAND_LABELS: Record<AgeBand, string> = {
  AGE_0_12: '0 a 12',
  AGE_13_17: '13 a 17',
  AGE_18_29: '18 a 29',
  AGE_30_44: '30 a 44',
  AGE_45_59: '45 a 59',
  AGE_60_PLUS: '60 ou mais',
};

export const DISABILITY_LABELS: Record<DisabilityType, string> = {
  VISUAL: 'Visual',
  AUDITIVA: 'Auditiva',
  MOBILIDADE_REDUZIDA: 'Mobilidade reduzida',
  OUTRA: 'Outra',
};

export const VIEW_TABS: {
  id: 'overview' | 'profile' | 'accessibility' | 'retention';
  label: string;
}[] = [
  { id: 'overview', label: 'Ocupação' },
  { id: 'profile', label: 'Perfil do público' },
  { id: 'accessibility', label: 'Acessibilidade' },
  { id: 'retention', label: 'Retenção' },
];

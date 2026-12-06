export const PERIOD_PRESETS = [
  'ONE_MONTH',
  'TWO_MONTHS',
  'SIX_MONTHS',
  'ONE_YEAR',
  'CUSTOM',
] as const;
export type PeriodPreset = (typeof PERIOD_PRESETS)[number];

export const DEFAULT_PERIOD_PRESET: PeriodPreset = 'SIX_MONTHS';

export const AGE_BANDS = [
  'AGE_0_12',
  'AGE_13_17',
  'AGE_18_29',
  'AGE_30_44',
  'AGE_45_59',
  'AGE_60_PLUS',
] as const;
export type AgeBand = (typeof AGE_BANDS)[number];

export const DISABILITY_TYPES = [
  'VISUAL',
  'AUDITIVA',
  'MOBILIDADE_REDUZIDA',
  'OUTRA',
] as const;
export type DisabilityType = (typeof DISABILITY_TYPES)[number];

export const RETENTION_UNITS = ['DAY', 'MONTH', 'YEAR'] as const;
export type RetentionUnit = (typeof RETENTION_UNITS)[number];

export const COMPARISON_KINDS = ['EVENTS', 'CATEGORIES', 'PERIODS'] as const;
export type ComparisonKind = (typeof COMPARISON_KINDS)[number];

export const DASHBOARD_PERMISSIONS = {
  READ: 'dashboard:read',
  REPORT: 'dashboard:report',
  SETTINGS: 'dashboard:settings',
} as const;
export type DashboardPermission =
  (typeof DASHBOARD_PERMISSIONS)[keyof typeof DASHBOARD_PERMISSIONS];

export const MIN_GROUP_SIZE = 5;
export const COMPARISON_MIN_ITEMS = 2;
export const COMPARISON_MAX_ITEMS = 5;
export const MAX_RETENTION_DAYS = 3650;
export const DASHBOARD_PAGE_SIZE = 20;
export const DASHBOARD_MAX_PAGE_SIZE = 100;

import type { DashboardFilter, PeriodPreset } from '@repo/utils';
import { InvalidPeriodError } from './errors';
import type { RetentionWindow } from './facts';

const MONTHS_BY_PRESET: Record<Exclude<PeriodPreset, 'CUSTOM'>, number> = {
  ONE_MONTH: 1,
  TWO_MONTHS: 2,
  SIX_MONTHS: 6,
  ONE_YEAR: 12,
};

const DAY_MS = 86_400_000;
const SAO_PAULO_TIME_ZONE = 'America/Sao_Paulo';

export function addMonthsClamped(date: Date, months: number): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + months;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(date.getUTCDate(), lastDay)));
}

export function addWindow(date: Date, window: RetentionWindow): Date {
  if (window.unit === 'DAY') {
    return new Date(date.getTime() + window.value * DAY_MS);
  }
  const months = window.unit === 'MONTH' ? window.value : window.value * 12;
  return addMonthsClamped(date, months);
}

export function parseIsoDate(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    throw new InvalidPeriodError('Data inválida');
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new InvalidPeriodError('Data inválida');
  }
  return date;
}

export function localDateString(
  date: Date,
  timeZone = SAO_PAULO_TIME_ZONE,
): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function todayLocalDate(
  now: Date,
  timeZone = SAO_PAULO_TIME_ZONE,
): Date {
  return parseIsoDate(localDateString(now, timeZone));
}

export class DateRange {
  private constructor(
    public readonly start: Date,
    public readonly end: Date,
  ) {}

  static of(start: Date, end: Date): DateRange {
    if (start.getTime() > end.getTime()) {
      throw new InvalidPeriodError(
        'A data inicial não pode ser posterior à data final',
      );
    }
    return new DateRange(start, end);
  }

  static fromFilter(
    filter: Pick<DashboardFilter, 'preset' | 'startDate' | 'endDate'>,
    todayLocal: Date,
  ): DateRange {
    if (filter.preset === 'CUSTOM') {
      if (!filter.startDate || !filter.endDate) {
        throw new InvalidPeriodError('Informe a data inicial e a data final');
      }
      return DateRange.of(
        parseIsoDate(filter.startDate),
        parseIsoDate(filter.endDate),
      );
    }

    const months = MONTHS_BY_PRESET[filter.preset];
    return DateRange.of(addMonthsClamped(todayLocal, -months), todayLocal);
  }

  shiftYears(years: number): DateRange {
    return new DateRange(
      addMonthsClamped(this.start, years * 12),
      addMonthsClamped(this.end, years * 12),
    );
  }

  toIso(): { start: string; end: string } {
    return {
      start: this.start.toISOString().slice(0, 10),
      end: this.end.toISOString().slice(0, 10),
    };
  }
}

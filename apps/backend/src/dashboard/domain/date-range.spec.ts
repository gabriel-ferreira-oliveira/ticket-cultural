import {
  addMonthsClamped,
  addWindow,
  DateRange,
  localDateString,
  parseIsoDate,
  todayLocalDate,
} from './date-range';
import { InvalidPeriodError } from './errors';

describe('DateRange', () => {
  it('mantém o último dia do mês ao somar meses', () => {
    expect(addMonthsClamped(new Date('2026-01-31T00:00:00Z'), 1)).toEqual(
      new Date('2026-02-28T00:00:00Z'),
    );
    expect(addMonthsClamped(new Date('2024-01-31T00:00:00Z'), 1)).toEqual(
      new Date('2024-02-29T00:00:00Z'),
    );
  });

  it('resolve seis meses a partir da data local de hoje', () => {
    const today = parseIsoDate('2026-11-30');
    const range = DateRange.fromFilter({ preset: 'SIX_MONTHS' }, today);
    expect(range.toIso()).toEqual({
      start: '2026-05-30',
      end: '2026-11-30',
    });
  });

  it('exige as duas datas no período personalizado', () => {
    expect(() =>
      DateRange.fromFilter(
        { preset: 'CUSTOM', startDate: '2026-11-01' },
        parseIsoDate('2026-11-30'),
      ),
    ).toThrow(InvalidPeriodError);
  });

  it('rejeita data inicial posterior à final', () => {
    expect(() =>
      DateRange.of(parseIsoDate('2026-11-30'), parseIsoDate('2026-11-01')),
    ).toThrow(InvalidPeriodError);
  });

  it('desloca um ano preservando dia e mês, com clamp em 29/02', () => {
    const range = DateRange.of(
      parseIsoDate('2028-02-29'),
      parseIsoDate('2028-03-31'),
    );
    expect(range.shiftYears(-1).toIso()).toEqual({
      start: '2027-02-28',
      end: '2027-03-31',
    });
  });

  it('calcula a janela de retenção em meses com clamp', () => {
    expect(
      addWindow(new Date('2026-08-31T00:00:00Z'), {
        value: 6,
        unit: 'MONTH',
      }),
    ).toEqual(new Date('2027-02-28T00:00:00Z'));
  });

  it('rejeita data inexistente', () => {
    expect(() => parseIsoDate('2026-02-30')).toThrow(InvalidPeriodError);
    expect(() => parseIsoDate('30/11/2026')).toThrow(InvalidPeriodError);
  });

  it('resolve a data local de São Paulo', () => {
    expect(localDateString(new Date('2026-12-01T02:00:00Z'))).toBe(
      '2026-11-30',
    );
    expect(todayLocalDate(new Date('2026-12-01T02:00:00Z'))).toEqual(
      parseIsoDate('2026-11-30'),
    );
  });
});

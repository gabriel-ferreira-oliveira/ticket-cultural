import { ageAt, predominantAgeBand, toAgeBand } from './age-band';

describe('Faixa etária', () => {
  it('classifica as bordas das faixas', () => {
    expect(toAgeBand(0)).toBe('AGE_0_12');
    expect(toAgeBand(12)).toBe('AGE_0_12');
    expect(toAgeBand(13)).toBe('AGE_13_17');
    expect(toAgeBand(17)).toBe('AGE_13_17');
    expect(toAgeBand(18)).toBe('AGE_18_29');
    expect(toAgeBand(29)).toBe('AGE_18_29');
    expect(toAgeBand(30)).toBe('AGE_30_44');
    expect(toAgeBand(44)).toBe('AGE_30_44');
    expect(toAgeBand(45)).toBe('AGE_45_59');
    expect(toAgeBand(59)).toBe('AGE_45_59');
    expect(toAgeBand(60)).toBe('AGE_60_PLUS');
  });

  it('rejeita idade negativa', () => {
    expect(() => toAgeBand(-1)).toThrow(RangeError);
  });

  it('calcula a idade na data do evento', () => {
    const eventDate = new Date('2026-11-18T00:00:00Z');
    expect(ageAt(eventDate, new Date('2008-11-18T00:00:00Z'))).toBe(18);
    expect(ageAt(eventDate, new Date('2008-11-19T00:00:00Z'))).toBe(17);
    expect(() => ageAt(eventDate, new Date('2027-01-01T00:00:00Z'))).toThrow(
      RangeError,
    );
  });

  it('escolhe a faixa mais jovem no empate', () => {
    expect(predominantAgeBand({ AGE_18_29: 5, AGE_30_44: 5 })).toBe(
      'AGE_18_29',
    );
  });

  it('retorna nulo sem contagens', () => {
    expect(predominantAgeBand({})).toBeNull();
  });
});

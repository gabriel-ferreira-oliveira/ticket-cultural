import { protectCount, protectDistribution } from './small-group-protection';

describe('Proteção de grupos pequenos', () => {
  it('não suprime zero, suprime de 1 a 4 e libera 5', () => {
    expect(protectCount(0)).toEqual({ value: 0, suppressed: false });
    expect(protectCount(1)).toEqual({
      value: null,
      suppressed: true,
      reason: 'SMALL_GROUP',
    });
    expect(protectCount(4)).toEqual({
      value: null,
      suppressed: true,
      reason: 'SMALL_GROUP',
    });
    expect(protectCount(5)).toEqual({ value: 5, suppressed: false });
  });

  it('aplica supressão complementar quando só uma célula é suprimida', () => {
    const result = protectDistribution({ a: 10, b: 3, c: 8 });
    expect(result.a).toEqual({ value: 10, suppressed: false });
    expect(result.b).toEqual({
      value: null,
      suppressed: true,
      reason: 'SMALL_GROUP',
    });
    expect(result.c).toEqual({
      value: null,
      suppressed: true,
      reason: 'COMPLEMENTARY',
    });
  });

  it('não aplica complementar quando duas células já estão suprimidas', () => {
    const result = protectDistribution({ a: 2, b: 3, c: 10 });
    expect(result.a.suppressed).toBe(true);
    expect(result.b.suppressed).toBe(true);
    expect(result.c).toEqual({ value: 10, suppressed: false });
  });

  it('não busca célula para complementar quando não há valor visível positivo', () => {
    const result = protectDistribution({ a: 2, b: 0 });
    expect(result.a.suppressed).toBe(true);
    expect(result.b).toEqual({ value: 0, suppressed: false });
  });
});

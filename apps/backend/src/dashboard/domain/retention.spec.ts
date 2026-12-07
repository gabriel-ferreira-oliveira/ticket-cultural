import { computeRetention, emptyRetentionIndicator } from './retention';

const window = { value: 12, unit: 'MONTH' as const };

function fact(personId: string, eventId: string, iso: string) {
  return {
    personId,
    eventId,
    eventStartsAt: new Date(iso),
  };
}

describe('Retenção', () => {
  it('conta quem voltou dentro da janela', () => {
    const result = computeRetention(
      [fact('p1', 'e1', '2026-01-10T00:00:00Z')],
      [
        fact('p1', 'e1', '2026-01-10T00:00:00Z'),
        fact('p1', 'e2', '2026-06-10T00:00:00Z'),
      ],
      window,
    );
    expect(result).toMatchObject({
      base: 1,
      returned: 1,
      rate: 100,
      returnedPersonIds: ['p1'],
    });
  });

  it('não conta retorno após o fim da janela', () => {
    const result = computeRetention(
      [fact('p1', 'e1', '2026-01-10T00:00:00Z')],
      [
        fact('p1', 'e1', '2026-01-10T00:00:00Z'),
        fact('p1', 'e2', '2027-01-11T00:00:00Z'),
      ],
      window,
    );
    expect(result.returned).toBe(0);
    expect(result.rate).toBe(0);
  });

  it('não conta o mesmo evento como retorno', () => {
    const result = computeRetention(
      [fact('p1', 'e1', '2026-01-10T00:00:00Z')],
      [
        fact('p1', 'e1', '2026-01-10T00:00:00Z'),
        fact('p1', 'e1', '2026-02-10T00:00:00Z'),
      ],
      window,
    );
    expect(result.returned).toBe(0);
  });

  it('retorna nulo quando a base é vazia', () => {
    const result = computeRetention([], [], window);
    expect(result).toMatchObject({ base: 0, returned: 0, rate: null });
  });

  it('usa clamp de mês na janela', () => {
    const result = computeRetention(
      [fact('p1', 'e1', '2026-08-31T00:00:00Z')],
      [
        fact('p1', 'e1', '2026-08-31T00:00:00Z'),
        fact('p1', 'e2', '2027-02-28T00:00:00Z'),
      ],
      { value: 6, unit: 'MONTH' },
    );
    expect(result.returned).toBe(1);
  });

  it('monta indicador vazio com a janela informada', () => {
    expect(emptyRetentionIndicator(window)).toMatchObject({
      rate: null,
      window,
      mostFrequentAgeBand: null,
    });
  });
});

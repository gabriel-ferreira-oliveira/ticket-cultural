import { calcularStatusEvento } from './evento-status.util';

describe('calcularStatusEvento', () => {
  const inicio = new Date('2026-12-08T10:00:00.000Z');
  const fim = new Date('2026-12-08T12:00:00.000Z');

  it.each([
    [new Date('2026-12-08T09:59:59.999Z'), 'Não Iniciado'],
    [inicio, 'Em Andamento'],
    [new Date('2026-12-08T11:00:00.000Z'), 'Em Andamento'],
    [fim, 'Concluído'],
    [new Date('2026-12-08T12:00:00.001Z'), 'Concluído'],
  ])('returns the correct status at %s', (agora, status) => {
    expect(calcularStatusEvento(inicio, fim, agora)).toBe(status);
  });
});

import { PoliticaDeDestaque } from './politica-de-destaque';
import { DestaqueLimiteError } from './errors/destaque-limite.error';

const EVENTO = 'evento-1';
const AGORA = 1_000_000;

describe('PoliticaDeDestaque', () => {
  let politica: PoliticaDeDestaque;

  beforeEach(() => {
    politica = new PoliticaDeDestaque();
  });

  it('aceita até 5 assentos e recusa o sexto', () => {
    expect(() =>
      politica.atualizar('u1', EVENTO, ['A1', 'A2', 'A3', 'A4', 'A5'], AGORA),
    ).not.toThrow();
    expect(() =>
      politica.atualizar(
        'u1',
        EVENTO,
        ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'],
        AGORA,
      ),
    ).toThrow(DestaqueLimiteError);
  });

  it('expira após 10 segundos sem renovação', () => {
    politica.atualizar('u1', EVENTO, ['D6'], AGORA);
    expect(politica.snapshot(EVENTO, AGORA + 9_999).assentos).toEqual(['D6']);
    expect(politica.snapshot(EVENTO, AGORA + 10_000).assentos).toEqual([]);
  });

  it('renovação idêntica não muda a seleção atual nem republica', () => {
    politica.atualizar('u1', EVENTO, ['D6'], AGORA);
    const renovacao = politica.atualizar('u1', EVENTO, ['D6'], AGORA + 2_000);
    expect(renovacao.mudou).toBe(false);
    const snapshot = politica.snapshot(EVENTO, AGORA + 2_000);
    expect(snapshot.assentos).toEqual(['D6']);
    expect(snapshot.selecaoAtual).toEqual(['D6']);
    expect(snapshot.atualizadoEm).toBe(new Date(AGORA).toISOString());
  });

  it('renovação idêntica estende o TTL', () => {
    politica.atualizar('u1', EVENTO, ['D6'], AGORA);
    politica.atualizar('u1', EVENTO, ['D6'], AGORA + 5_000);
    expect(politica.snapshot(EVENTO, AGORA + 14_999).assentos).toEqual(['D6']);
    expect(politica.snapshot(EVENTO, AGORA + 15_000).assentos).toEqual([]);
  });

  it('mantém a união e usa a seleção que mudou por último', () => {
    politica.atualizar('u1', EVENTO, ['D6'], AGORA);
    politica.atualizar('u2', EVENTO, ['G18', 'G19'], AGORA + 1_000);
    let snapshot = politica.snapshot(EVENTO, AGORA + 1_000);
    expect(snapshot.assentos).toEqual(['D6', 'G18', 'G19']);
    expect(snapshot.selecaoAtual).toEqual(['G18', 'G19']);

    politica.atualizar('u1', EVENTO, ['H32'], AGORA + 2_000);
    snapshot = politica.snapshot(EVENTO, AGORA + 2_000);
    expect(snapshot.assentos).toEqual(['G18', 'G19', 'H32']);
    expect(snapshot.selecaoAtual).toEqual(['H32']);
  });

  it('limita a 4 usuários e remove o mais antigo', () => {
    politica.atualizar('u1', EVENTO, ['A1'], AGORA);
    politica.atualizar('u2', EVENTO, ['A2'], AGORA + 1_000);
    politica.atualizar('u3', EVENTO, ['A3'], AGORA + 2_000);
    politica.atualizar('u4', EVENTO, ['A4'], AGORA + 3_000);
    const resultado = politica.atualizar('u5', EVENTO, ['A5'], AGORA + 4_000);

    expect(resultado.mudou).toBe(true);
    const snapshot = politica.snapshot(EVENTO, AGORA + 4_000);
    expect(snapshot.assentos).toEqual(['A2', 'A3', 'A4', 'A5']);
    expect(snapshot.assentos).not.toContain('A1');
  });

  it('limpa o destaque com lista vazia', () => {
    politica.atualizar('u1', EVENTO, ['D6'], AGORA);
    const limpeza = politica.atualizar('u1', EVENTO, [], AGORA + 1_000);
    expect(limpeza.mudou).toBe(true);
    expect(politica.snapshot(EVENTO, AGORA + 1_000).assentos).toEqual([]);
  });

  it('substitui o destaque do usuário ao trocar de evento', () => {
    politica.atualizar('u1', 'evento-1', ['D6'], AGORA);
    politica.atualizar('u1', 'evento-2', ['G18'], AGORA + 1_000);
    expect(politica.snapshot('evento-1', AGORA + 1_000).assentos).toEqual([]);
    expect(politica.snapshot('evento-2', AGORA + 1_000).assentos).toEqual([
      'G18',
    ]);
  });

  it('expirar devolve os eventos afetados', () => {
    politica.atualizar('u1', 'evento-1', ['D6'], AGORA);
    politica.atualizar('u2', 'evento-2', ['G18'], AGORA + 1_000);
    const expirados = politica.expirar(AGORA + 10_000);
    expect(expirados.map((resultado) => resultado.eventoId)).toEqual([
      'evento-1',
    ]);
    expect(politica.snapshot('evento-1', AGORA + 10_000).assentos).toEqual([]);
    expect(politica.snapshot('evento-2', AGORA + 10_000).assentos).toEqual([
      'G18',
    ]);
  });
});

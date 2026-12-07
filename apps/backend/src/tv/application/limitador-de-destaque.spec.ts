import { LimitadorDeDestaque } from './limitador-de-destaque';
import { DestaqueRateLimitError } from '../domain/errors/destaque-rate-limit.error';

describe('LimitadorDeDestaque', () => {
  it('permite 5 chamadas por segundo e recusa a sexta', () => {
    const limitador = new LimitadorDeDestaque();
    for (let indice = 0; indice < 5; indice += 1) {
      expect(() => limitador.consumir('u1', 1_000)).not.toThrow();
    }
    expect(() => limitador.consumir('u1', 1_000)).toThrow(
      DestaqueRateLimitError,
    );
  });

  it('libera a janela depois de um segundo', () => {
    const limitador = new LimitadorDeDestaque();
    for (let indice = 0; indice < 5; indice += 1) {
      limitador.consumir('u1', 1_000);
    }
    expect(() => limitador.consumir('u1', 2_001)).not.toThrow();
  });

  it('separa usuários', () => {
    const limitador = new LimitadorDeDestaque();
    for (let indice = 0; indice < 5; indice += 1) {
      limitador.consumir('u1', 1_000);
    }
    expect(() => limitador.consumir('u2', 1_000)).not.toThrow();
  });
});

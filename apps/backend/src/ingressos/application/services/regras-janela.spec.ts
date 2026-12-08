import {
  estaNaJanelaEmissao,
  podeCancelarOuTrocar,
  podeReimprimir,
} from './regras-janela';
import type { EventoResumo } from '../ports/evento.port';

const evento: EventoResumo = {
  id: 'evento-1',
  titulo: 'Concerto',
  inicio: new Date('2026-01-10T20:00:00.000Z'),
  fim: new Date('2026-01-10T22:00:00.000Z'),
  antecedenciaEmissaoHoras: 2,
  toleranciaEmissaoMinutos: 15,
  status: 'NAO_INICIADO',
};

const em = (iso: string): Date => new Date(iso);

describe('regras de janela do ingresso', () => {
  it('abre a emissão na antecedência e fecha na tolerância', () => {
    expect(estaNaJanelaEmissao(evento, em('2026-01-10T17:59:59.000Z'))).toBe(
      false,
    );
    expect(estaNaJanelaEmissao(evento, em('2026-01-10T18:00:00.000Z'))).toBe(
      true,
    );
    expect(estaNaJanelaEmissao(evento, em('2026-01-10T20:15:00.000Z'))).toBe(
      true,
    );
    expect(estaNaJanelaEmissao(evento, em('2026-01-10T20:15:01.000Z'))).toBe(
      false,
    );
  });

  it('bloqueia evento cancelado ou desabilitado', () => {
    expect(
      estaNaJanelaEmissao(
        { ...evento, status: 'CANCELADO' },
        em('2026-01-10T19:00:00.000Z'),
      ),
    ).toBe(false);
    expect(
      estaNaJanelaEmissao(
        { ...evento, status: 'DESABILITADO' },
        em('2026-01-10T19:00:00.000Z'),
      ),
    ).toBe(false);
  });

  it('permite ao Administrador cancelar/trocar até o fim do evento', () => {
    expect(
      podeCancelarOuTrocar(evento, 2, em('2026-01-10T21:59:59.000Z')),
    ).toBe(true);
    expect(
      podeCancelarOuTrocar(evento, 2, em('2026-01-10T22:00:00.000Z')),
    ).toBe(true);
    expect(
      podeCancelarOuTrocar(evento, 2, em('2026-01-10T22:00:01.000Z')),
    ).toBe(false);
  });

  it('permite ao Funcionário cancelar/trocar somente na janela', () => {
    expect(
      podeCancelarOuTrocar(evento, 1, em('2026-01-10T20:15:00.000Z')),
    ).toBe(true);
    expect(
      podeCancelarOuTrocar(evento, 1, em('2026-01-10T20:15:01.000Z')),
    ).toBe(false);
  });

  it('nega cancelamento para perfil desconhecido', () => {
    expect(
      podeCancelarOuTrocar(evento, null, em('2026-01-10T19:00:00.000Z')),
    ).toBe(false);
  });

  it('permite reimpressão somente antes do início do evento', () => {
    expect(podeReimprimir(evento, em('2026-01-10T19:59:59.000Z'))).toBe(true);
    expect(podeReimprimir(evento, em('2026-01-10T20:00:00.000Z'))).toBe(false);
    expect(
      podeReimprimir(
        { ...evento, status: 'CANCELADO' },
        em('2026-01-10T19:00:00.000Z'),
      ),
    ).toBe(false);
  });
});

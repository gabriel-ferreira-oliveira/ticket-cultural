import { describe, expect, it } from 'vitest';
import type { AssentoMapaView } from './assento-mapa.component';
import {
  alternarSelecao,
  selecionarFileira,
  selecionarIntervalo,
} from './selecao-assentos';

function assento(
  id: string,
  fila: string,
  numero: number,
  situacao: AssentoMapaView['situacao'] = 'DISPONIVEL',
): AssentoMapaView {
  return {
    assentoId: id,
    situacao,
    bloqueioId: null,
    layout: {
      fila,
      numero,
      tipo: 'SIMPLES',
      preferencial: false,
      setor: 'CENTRAL',
      x: numero * 32,
      y: 100,
      rotacao: 0,
      exibirNoMapa: true,
    },
  };
}

describe('selecao-assentos', () => {
  it('alterna um assento respeitando o limite', () => {
    const atual = new Set<string>();
    expect(alternarSelecao(atual, 'a1')).toEqual(new Set(['a1']));
    expect(alternarSelecao(new Set(['a1']), 'a1')).toEqual(new Set());
    expect(alternarSelecao(new Set(['a1']), 'a2', 1)).toBeNull();
  });

  it('substitui o assento indicado quando o limite está cheio', () => {
    expect(alternarSelecao(new Set(['a1']), 'a2', 1, 'a1')).toEqual(
      new Set(['a2']),
    );
    expect(
      alternarSelecao(new Set(['a1', 'a2']), 'a3', 2, 'a2'),
    ).toEqual(new Set(['a1', 'a3']));
    expect(alternarSelecao(new Set(['a1']), 'a2', 1, 'a9')).toBeNull();
  });

  it('seleciona o intervalo entre o último assento e o atual', () => {
    const assentos = [
      assento('a1', 'A', 1),
      assento('a2', 'A', 2),
      assento('a3', 'A', 3),
    ];

    expect(selecionarIntervalo(assentos, new Set(['a1']), 'a1', 'a3')).toEqual(
      new Set(['a1', 'a2', 'a3']),
    );
    expect(
      selecionarIntervalo(assentos, new Set(['a1']), 'a1', 'a3', 2),
    ).toBeNull();
  });

  it('seleciona e remove a fileira apenas com assentos disponíveis', () => {
    const assentos = [
      assento('a1', 'A', 1),
      assento('a2', 'A', 2),
      assento('a3', 'A', 3, 'OCUPADO'),
      assento('b1', 'B', 1),
    ];

    const selecionados = selecionarFileira(assentos, new Set(), 'A');
    expect(selecionados).toEqual(new Set(['a1', 'a2']));
    expect(selecionarFileira(assentos, selecionados!, 'A')).toEqual(new Set());
    expect(selecionarFileira(assentos, new Set(), 'A', 1)).toBeNull();
  });
});

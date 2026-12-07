import { describe, expect, it } from 'vitest';
import type { SituacaoNoEvento } from '@repo/utils';
import { REFERENCIA_PLATEIA } from '../../pages/assentos/assento-planta.referencia';
import casosJson from './sugestao-ingressos.casos.json';
import {
  EIXO_Y,
  LIMITE_INGRESSOS,
  elegivelParaSugestao,
  janelaAoArrastar,
  sugerirGrupo,
  type AssentoSugestao,
} from './sugestao-ingressos';

interface CasoReferencia {
  ocupados: string[];
  bloqueados: string[];
  sugestoes: Record<string, string[] | null>;
}

interface ArquivoCasos {
  regra: string;
  eixo_y: number;
  casos: Record<string, CasoReferencia>;
}

const casos = casosJson as ArquivoCasos;

function criarAssentos(): AssentoSugestao[] {
  return REFERENCIA_PLATEIA.map((assento) => ({
    id: assento.id,
    fileira: assento.fileira,
    numero: assento.numero,
    bloco: assento.bloco,
    tipo: assento.cadeirante
      ? 'CADEIRANTE'
      : assento.span === 2
        ? 'DUPLO'
        : 'SIMPLES',
    preferencial: false,
    situacao: 'DISPONIVEL',
    y: assento.y,
  }));
}

function comOcupacao(
  assentos: AssentoSugestao[],
  ocupados: readonly string[],
  bloqueados: readonly string[],
): AssentoSugestao[] {
  const ocupadosSet = new Set(ocupados);
  const bloqueadosSet = new Set(bloqueados);

  return assentos.map((assento) => {
    let situacao: SituacaoNoEvento = 'DISPONIVEL';
    if (ocupadosSet.has(assento.id)) {
      situacao = 'OCUPADO';
    } else if (bloqueadosSet.has(assento.id)) {
      situacao = 'BLOQUEADO_MANUTENCAO';
    }
    return { ...assento, situacao };
  });
}

function ids(grupo: AssentoSugestao[] | null): string[] | null {
  return grupo?.map((assento) => assento.id) ?? null;
}

describe('sugestão de grupo de ingressos', () => {
  it('respeita o limite de 5 ingressos por reserva', () => {
    const assentos = criarAssentos();

    expect(LIMITE_INGRESSOS).toBe(5);
    expect(EIXO_Y).toBe(casos.eixo_y);
    expect(sugerirGrupo(assentos, 0)).toBeNull();
    expect(sugerirGrupo(assentos, 6)).toBeNull();
    expect(sugerirGrupo(assentos, 1.5)).toBeNull();
    expect(ids(sugerirGrupo(assentos, 5))).not.toBeNull();
  });

  it('acerta os casos da referência na sala vazia', () => {
    const assentos = criarAssentos();
    const caso = casos.casos['sala_vazia'];

    for (const n of [1, 2, 3, 4, 5]) {
      expect(ids(sugerirGrupo(assentos, n, casos.eixo_y))).toEqual(
        caso.sugestoes[String(n)],
      );
    }
  });

  it('acerta os casos da referência com a ocupação do arquivo', () => {
    const assentos = comOcupacao(
      criarAssentos(),
      casos.casos['ocupacao_da_referencia_da_tv'].ocupados,
      casos.casos['ocupacao_da_referencia_da_tv'].bloqueados,
    );
    const caso = casos.casos['ocupacao_da_referencia_da_tv'];

    for (const n of [1, 2, 3, 4, 5]) {
      expect(ids(sugerirGrupo(assentos, n, casos.eixo_y))).toEqual(
        caso.sugestoes[String(n)],
      );
    }
  });

  it('nunca inclui assento ocupado, bloqueado, duplo, cadeirante ou preferencial', () => {
    const assentos = criarAssentos();
    const duplo = assentos.find((assento) => assento.tipo === 'DUPLO');
    const cadeirante = assentos.find((assento) => assento.tipo === 'CADEIRANTE');
    const preferencial = assentos.find((assento) => assento.tipo === 'SIMPLES');
    const ocupado = assentos.find((assento) => assento.tipo === 'SIMPLES');

    expect(duplo).toBeTruthy();
    expect(cadeirante).toBeTruthy();
    expect(preferencial).toBeTruthy();
    expect(ocupado).toBeTruthy();

    const alterados = assentos.map((assento) => {
      if (assento.id === preferencial?.id) {
        return { ...assento, preferencial: true };
      }
      if (assento.id === ocupado?.id) {
        return { ...assento, situacao: 'OCUPADO' as SituacaoNoEvento };
      }
      return assento;
    });

    const grupos = [1, 2, 3, 4, 5]
      .map((n) => sugerirGrupo(alterados, n))
      .filter((grupo): grupo is AssentoSugestao[] => grupo !== null);

    for (const grupo of grupos) {
      expect(grupo.every(elegivelParaSugestao)).toBe(true);
      expect(grupo.some((assento) => assento.id === duplo?.id)).toBe(false);
      expect(grupo.some((assento) => assento.id === cadeirante?.id)).toBe(false);
      expect(grupo.some((assento) => assento.id === preferencial?.id)).toBe(false);
      expect(grupo.some((assento) => assento.id === ocupado?.id)).toBe(false);
    }
  });

  it('mantém o grupo em uma única fileira e bloco, com números consecutivos', () => {
    const assentos = criarAssentos();

    for (const n of [1, 2, 3, 4, 5]) {
      const grupo = sugerirGrupo(assentos, n);
      expect(grupo).not.toBeNull();
      const primeiro = grupo?.[0];
      expect(grupo?.every((assento) => assento.fileira === primeiro?.fileira)).toBe(true);
      expect(grupo?.every((assento) => assento.bloco === primeiro?.bloco)).toBe(true);
      expect(
        grupo?.every(
          (assento, indice) =>
            indice === 0 || assento.numero === (grupo[indice - 1]?.numero ?? 0) + 1,
        ),
      ).toBe(true);
    }
  });

  it('não encontra grupo quando não há N lugares livres seguidos', () => {
    const assentos = criarAssentos();
    const linha = assentos
      .filter((assento) => assento.fileira === 'A' && assento.bloco === 'CENTRAL')
      .sort((a, b) => a.numero - b.numero)
      .slice(0, 3);

    expect(linha).toHaveLength(3);
    expect(sugerirGrupo(linha, 4)).toBeNull();
  });

  it('move a janela preservando o ponto de agarre', () => {
    const assentos = criarAssentos();
    const linha = assentos
      .filter((assento) => assento.fileira === 'A' && assento.bloco === 'CENTRAL')
      .sort((a, b) => a.numero - b.numero);
    const indice = 2;
    const grupo = janelaAoArrastar(linha, 3, indice, 1);

    expect(ids(grupo)).toEqual(['A13', 'A14', 'A15']);
  });

  it('mantém a última posição válida quando o alvo está ocupado', () => {
    const assentos = criarAssentos().map((assento) =>
      assento.id === 'A14'
        ? { ...assento, situacao: 'OCUPADO' as SituacaoNoEvento }
        : assento,
    );
    const linha = assentos
      .filter((assento) => assento.fileira === 'A' && assento.bloco === 'CENTRAL')
      .sort((a, b) => a.numero - b.numero);

    expect(janelaAoArrastar(linha, 3, 2, 1)).toBeNull();
  });

  it('permite qualquer poltrona livre com N = 1 e recusa especiais com N >= 2', () => {
    const assentos = criarAssentos();
    const linha = assentos
      .filter((assento) => assento.fileira === 'A' && assento.bloco === 'CENTRAL')
      .sort((a, b) => a.numero - b.numero);
    const indiceDuplo = linha.findIndex((assento) => assento.tipo === 'DUPLO');

    expect(indiceDuplo).toBeGreaterThanOrEqual(0);
    expect(ids(janelaAoArrastar(linha, 1, indiceDuplo, 0))).toEqual([
      linha[indiceDuplo].id,
    ]);
    expect(janelaAoArrastar(linha, 2, indiceDuplo, 0)).toBeNull();
  });

  it('recusa arraste com N fora do limite ou offset inválido', () => {
    const assentos = criarAssentos();
    const linha = assentos
      .filter((assento) => assento.fileira === 'A' && assento.bloco === 'CENTRAL')
      .sort((a, b) => a.numero - b.numero);

    expect(janelaAoArrastar(linha, 6, 0, 0)).toBeNull();
    expect(janelaAoArrastar(linha, 3, 0, 3)).toBeNull();
    expect(janelaAoArrastar(linha, 3, -1, 0)).toBeNull();
    expect(janelaAoArrastar(linha, 3, linha.length, 0)).toBeNull();
  });
});

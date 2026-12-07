import type { SituacaoNoEvento, TipoAssento } from '@repo/utils';

export type BlocoSugestao = 'SUPERIOR' | 'CENTRAL' | 'INFERIOR';

export interface AssentoSugestao {
  id: string;
  fileira: string;
  numero: number;
  bloco: BlocoSugestao;
  tipo: TipoAssento;
  preferencial: boolean;
  situacao: SituacaoNoEvento;
  y: number;
}

export const LIMITE_INGRESSOS = 5;
export const EIXO_Y = 470;

const FILEIRAS = 'ABCDEFGHIJK';
const BLOCO_INDICE: Record<BlocoSugestao, number> = {
  SUPERIOR: 0,
  CENTRAL: 1,
  INFERIOR: 2,
};

export function elegivelParaSugestao(assento: AssentoSugestao): boolean {
  return (
    assento.situacao === 'DISPONIVEL' &&
    assento.tipo === 'SIMPLES' &&
    !assento.preferencial
  );
}

export function sugerirGrupo(
  assentos: readonly AssentoSugestao[],
  n: number,
  eixoY = EIXO_Y,
): AssentoSugestao[] | null {
  if (!Number.isInteger(n) || n < 1 || n > LIMITE_INGRESSOS) {
    return null;
  }

  const linhas = new Map<string, AssentoSugestao[]>();
  for (const assento of assentos) {
    const chave = `${assento.fileira}|${assento.bloco}`;
    const linha = linhas.get(chave) ?? [];
    linha.push(assento);
    linhas.set(chave, linha);
  }

  let melhor: { chave: number[]; grupo: AssentoSugestao[] } | null = null;

  for (const linha of linhas.values()) {
    linha.sort((a, b) => a.numero - b.numero);
    let inelegiveis = 0;
    for (let indice = 0; indice < Math.min(n, linha.length); indice += 1) {
      inelegiveis += elegivelParaSugestao(linha[indice]) ? 0 : 1;
    }

    for (let indice = 0; indice + n <= linha.length; indice += 1) {
      if (indice > 0) {
        inelegiveis +=
          (elegivelParaSugestao(linha[indice + n - 1]) ? 0 : 1) -
          (elegivelParaSugestao(linha[indice - 1]) ? 0 : 1);
      }
      if (inelegiveis > 0) {
        continue;
      }

      const grupo = linha.slice(indice, indice + n);
      const consecutivos = grupo.every(
        (assento, posicao) =>
          posicao === 0 || assento.numero === grupo[posicao - 1].numero + 1,
      );
      if (!consecutivos) {
        continue;
      }

      const mediaY = grupo.reduce((total, assento) => total + assento.y, 0) / n;
      const chave = [
        FILEIRAS.indexOf(grupo[0].fileira),
        Math.round(Math.abs(mediaY - eixoY) * 1e6) / 1e6,
        BLOCO_INDICE[grupo[0].bloco],
        grupo[0].numero,
      ];

      if (!melhor || compararChaves(chave, melhor.chave) < 0) {
        melhor = { chave, grupo };
      }
    }
  }

  return melhor?.grupo ?? null;
}

export function janelaAoArrastar(
  linha: readonly AssentoSugestao[],
  n: number,
  indice: number,
  offsetAgarre: number,
  ok: (assento: AssentoSugestao) => boolean = n === 1
    ? (assento) => assento.situacao === 'DISPONIVEL'
    : elegivelParaSugestao,
): AssentoSugestao[] | null {
  if (!Number.isInteger(n) || n < 1 || n > LIMITE_INGRESSOS) {
    return null;
  }
  if (!Number.isInteger(indice) || indice < 0 || indice >= linha.length) {
    return null;
  }
  if (!Number.isInteger(offsetAgarre) || offsetAgarre < 0 || offsetAgarre >= n) {
    return null;
  }

  const preferida = indice - offsetAgarre;
  const inicios = Array.from({ length: n }, (_, posicao) => indice - posicao).sort(
    (a, b) => Math.abs(a - preferida) - Math.abs(b - preferida),
  );

  for (const inicio of inicios) {
    if (inicio < 0 || inicio + n > linha.length) {
      continue;
    }
    const grupo = linha.slice(inicio, inicio + n);
    const consecutivos = grupo.every(
      (assento, posicao) =>
        posicao === 0 || assento.numero === grupo[posicao - 1].numero + 1,
    );
    if (grupo.every(ok) && consecutivos) {
      return grupo;
    }
  }

  return null;
}

function compararChaves(a: number[], b: number[]): number {
  for (let indice = 0; indice < a.length; indice += 1) {
    if (a[indice] !== b[indice]) {
      return a[indice] - b[indice];
    }
  }
  return 0;
}

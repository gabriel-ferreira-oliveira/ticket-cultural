import { describe, expect, it } from 'vitest';
import type { LayoutAssentoDto } from '@repo/utils';
import type { AssentoMapaView } from './assento-mapa.component';
import {
  MEDIDAS_ASSENTO,
  PLANTA_V4,
  calcularX,
  gerarPlanta,
  spanAssento,
  type AssentoPlantaPosicionado,
  type RetanguloAssento,
} from './assento-planta.component.geometry';
import { REFERENCIA_PLATEIA } from './assento-planta.referencia';

const FILEIRAS: ReadonlyArray<{
  fila: string;
  esquerdo: number;
  central: number;
  direito: number;
}> = [
  { fila: 'A', esquerdo: 11, central: 11, direito: 11 },
  { fila: 'B', esquerdo: 12, central: 13, direito: 12 },
  { fila: 'C', esquerdo: 12, central: 13, direito: 14 },
  { fila: 'D', esquerdo: 12, central: 14, direito: 13 },
  { fila: 'E', esquerdo: 8, central: 9, direito: 8 },
  { fila: 'F', esquerdo: 12, central: 12, direito: 12 },
  { fila: 'G', esquerdo: 12, central: 13, direito: 12 },
  { fila: 'H', esquerdo: 12, central: 13, direito: 13 },
  { fila: 'I', esquerdo: 11, central: 14, direito: 10 },
  { fila: 'J', esquerdo: 13, central: 13, direito: 12 },
  { fila: 'K', esquerdo: 8, central: 14, direito: 9 },
];

const DUPLOS = new Set([
  'A11',
  'A22',
  'C25',
  'D12',
  'F12',
  'F24',
  'F25',
  'G12',
  'G26',
  'H25',
]);

const CADEIRANTES = new Set([
  'E5',
  'E7',
  'E9',
  'E11',
  'E13',
  'E15',
  'E20',
  'E22',
]);

function criarAssento(
  fila: string,
  numero: number,
  setor: LayoutAssentoDto['setor'],
  exibirNoMapa = true,
): AssentoMapaView {
  const identificacao = `${fila}${numero}`;
  const tipo: LayoutAssentoDto['tipo'] = DUPLOS.has(identificacao)
    ? 'DUPLO'
    : CADEIRANTES.has(identificacao)
      ? 'CADEIRANTE'
      : 'SIMPLES';

  return {
    layout: {
      fila,
      numero,
      tipo,
      preferencial: false,
      setor,
      x: 0,
      y: 0,
      rotacao: 0,
      exibirNoMapa,
    },
    assentoId: `assento-${fila}-${numero}`,
    situacao: 'DISPONIVEL',
    bloqueioId: null,
  };
}

function criarDadosReais(): AssentoMapaView[] {
  const assentos: AssentoMapaView[] = [];

  for (const { fila, esquerdo, central, direito } of FILEIRAS) {
    let numero = 1;
    for (const [setor, quantidade] of [
      ['ESQUERDO', esquerdo],
      ['CENTRAL', central],
      ['DIREITO', direito],
    ] as const) {
      for (let indice = 0; indice < quantidade; indice += 1) {
        assentos.push(criarAssento(fila, numero, setor));
        numero += 1;
      }
    }
  }

  assentos.push(
    criarAssento('IMP', 1, 'IMPRENSA', false),
    criarAssento('IMP', 2, 'IMPRENSA', false),
  );

  return assentos;
}

const todos = criarDadosReais();
const mapa = todos.filter(
  (assento) => assento.layout.exibirNoMapa && assento.layout.fila !== 'IMP',
);
const planta = gerarPlanta(todos);

interface Ponto {
  x: number;
  y: number;
}

function cantos(item: AssentoPlantaPosicionado, retangulo: RetanguloAssento): Ponto[] {
  const rad = (item.angulo * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  return [
    [retangulo.x0, retangulo.y0],
    [retangulo.x1, retangulo.y0],
    [retangulo.x1, retangulo.y1],
    [retangulo.x0, retangulo.y1],
  ].map(([x, y]) => ({
    x: item.x + x * cos - y * sin,
    y: item.y + x * sin + y * cos,
  }));
}

function eixos(pontos: Ponto[]): Ponto[] {
  const resultado: Ponto[] = [];
  for (let i = 0; i < pontos.length; i += 1) {
    const atual = pontos[i];
    const proximo = pontos[(i + 1) % pontos.length];
    const dx = proximo.x - atual.x;
    const dy = proximo.y - atual.y;
    const norma = Math.hypot(dx, dy);
    if (norma > 0) {
      resultado.push({ x: -dy / norma, y: dx / norma });
    }
  }
  return resultado;
}

function projetar(pontos: Ponto[], eixo: Ponto): [number, number] {
  const valores = pontos.map((ponto) => ponto.x * eixo.x + ponto.y * eixo.y);
  return [Math.min(...valores), Math.max(...valores)];
}

function retangulosSeCruzam(a: Ponto[], b: Ponto[]): boolean {
  for (const eixo of [...eixos(a), ...eixos(b)]) {
    const [minA, maxA] = projetar(a, eixo);
    const [minB, maxB] = projetar(b, eixo);
    if (maxA <= minB + 1e-6 || maxB <= minA + 1e-6) {
      return false;
    }
  }
  return true;
}

describe('geometria da planta v4 conforme a referência', () => {
  it('mantém os 388 assentos do mapa e os tipos reais', () => {
    expect(mapa).toHaveLength(388);
    expect(planta.assentos).toHaveLength(388);
    expect(planta.assentos.filter((item) => item.assento.layout.tipo === 'DUPLO')).toHaveLength(10);
    expect(
      planta.assentos.filter((item) => item.assento.layout.tipo === 'CADEIRANTE'),
    ).toHaveLength(8);
    expect(planta.assentos.some((item) => item.assento.layout.fila === 'IMP')).toBe(false);
  });

  it('numera cada fileira de 1..N sem repetição nem buraco', () => {
    const porFila = new Map<string, number[]>();

    for (const assento of mapa) {
      const fila = assento.layout.fila;
      const numeros = porFila.get(fila) ?? [];
      numeros.push(assento.layout.numero);
      porFila.set(fila, numeros);
    }

    for (const numeros of porFila.values()) {
      const ordenados = [...numeros].sort((a, b) => a - b);
      expect(ordenados).toEqual(
        Array.from({ length: ordenados.length }, (_, indice) => indice + 1),
      );
    }
  });

  it('bate com referencia-coords.json para todos os assentos', () => {
    expect(REFERENCIA_PLATEIA).toHaveLength(388);
    const porId = new Map(
      planta.assentos.map((item) => [
        `${item.coluna}${item.assento.layout.numero}`,
        item,
      ]),
    );

    for (const esperado of REFERENCIA_PLATEIA) {
      const item = porId.get(esperado.id);
      expect(item, esperado.id).toBeTruthy();
      expect(item?.bloco, esperado.id).toBe(esperado.bloco);
      expect(item?.span, esperado.id).toBe(esperado.span);
      expect(item?.assento.layout.tipo === 'CADEIRANTE', esperado.id).toBe(
        esperado.cadeirante,
      );
      expect(Math.abs((item?.x ?? 0) - esperado.x), esperado.id).toBeLessThanOrEqual(0.5);
      expect(Math.abs((item?.y ?? 0) - esperado.y), esperado.id).toBeLessThanOrEqual(0.5);
      expect(Math.abs((item?.angulo ?? 0) - esperado.angulo), esperado.id).toBeLessThanOrEqual(
        0.1,
      );
    }
  });

  it('aplica a regra provisória de alinhamento por bloco', () => {
    const porFila = new Map<string, AssentoPlantaPosicionado[]>();
    for (const item of planta.assentos) {
      const lista = porFila.get(item.coluna) ?? [];
      lista.push(item);
      porFila.set(item.coluna, lista);
    }

    for (const [fila, itens] of porFila) {
      const porBloco = new Map<string, AssentoPlantaPosicionado[]>();
      for (const item of itens) {
        const lista = porBloco.get(item.bloco) ?? [];
        lista.push(item);
        porBloco.set(item.bloco, lista);
      }

      for (const [bloco, assentos] of porBloco) {
        const ordenados = [...assentos].sort((a, b) => a.slot - b.slot);
        const primeiro = ordenados[0];
        const base =
          primeiro.y - (primeiro.slot + primeiro.span / 2) * PLANTA_V4.passoVertical;
        const totalSlots = ordenados.reduce((total, item) => total + item.span, 0);
        const capacidade = PLANTA_V4.capacidades[primeiro.bloco];
        const offsetEsperado =
          primeiro.bloco === 'SUPERIOR'
            ? capacidade - totalSlots
            : primeiro.bloco === 'CENTRAL'
              ? (capacidade - totalSlots) / 2
              : 0;

        expect(primeiro.slot, `${fila}/${bloco}`).toBeCloseTo(offsetEsperado, 6);
        expect(base, `${fila}/${bloco}`).toBeCloseTo(PLANTA_V4.y0s[primeiro.bloco], 6);

        for (let indice = 1; indice < ordenados.length; indice += 1) {
          const anterior = ordenados[indice - 1];
          const atual = ordenados[indice];
          expect(atual.slot, `${fila}/${bloco}`).toBeCloseTo(
            anterior.slot + anterior.span,
            6,
          );
          expect(atual.y, `${fila}/${bloco}`).toBeCloseTo(
            base + (atual.slot + atual.span / 2) * PLANTA_V4.passoVertical,
            6,
          );
        }
      }
    }
  });

  it('mantém o passo radial constante e gira cada assento para o foco', () => {
    const raioPorFila = new Map<string, number>();
    for (const item of planta.assentos) {
      raioPorFila.set(item.coluna, item.raio);
    }

    const filas = [...raioPorFila.keys()].sort((a, b) => a.localeCompare(b));
    for (let indice = 1; indice < filas.length; indice += 1) {
      const anterior = raioPorFila.get(filas[indice - 1]) ?? 0;
      const atual = raioPorFila.get(filas[indice]) ?? 0;
      expect(atual - anterior, `${filas[indice - 1]}-${filas[indice]}`).toBeCloseTo(
        PLANTA_V4.passoRaio,
        6,
      );
    }

    for (const item of planta.assentos) {
      const distancia = Math.hypot(
        item.x - PLANTA_V4.focoX,
        item.y - PLANTA_V4.centroY,
      );
      const anguloEsperado =
        (Math.asin((item.y - PLANTA_V4.centroY) / item.raio) * 180) / Math.PI;

      expect(distancia, `${item.coluna}:${item.assento.layout.numero}`).toBeCloseTo(
        item.raio,
        6,
      );
      expect(item.angulo).toBeCloseTo(anguloEsperado, 6);
    }
  });

  it('coloca as letras no topo, na base e coladas no primeiro assento central', () => {
    const centralPorFila = new Map<string, AssentoPlantaPosicionado[]>();
    for (const item of planta.assentos) {
      if (item.bloco !== 'CENTRAL') {
        continue;
      }
      const lista = centralPorFila.get(item.coluna) ?? [];
      lista.push(item);
      centralPorFila.set(item.coluna, lista);
    }

    expect(planta.rotulos).toHaveLength(11);

    for (const rotulo of planta.rotulos) {
      const raio =
        PLANTA_V4.raioBase +
        [...centralPorFila.keys()].sort((a, b) => a.localeCompare(b)).indexOf(rotulo.fila) *
          PLANTA_V4.passoRaio;
      const centrais = centralPorFila.get(rotulo.fila) ?? [];
      const primeiroTopo = Math.min(
        ...centrais.map(
          (item) =>
            item.y -
            (item.span * PLANTA_V4.passoVertical - 5) / 2,
        ),
      );

      expect(rotulo.ySuperior).toBe(PLANTA_V4.yRotuloSuperior);
      expect(rotulo.yInferior).toBe(PLANTA_V4.yRotuloInferior);
      expect(rotulo.yCentral).toBeCloseTo(
        primeiroTopo - PLANTA_V4.deslocamentoRotuloCentral,
        6,
      );
      expect(rotulo.xSuperior).toBeCloseTo(
        calcularX(raio, PLANTA_V4.yRotuloSuperior),
        6,
      );
      expect(rotulo.xInferior).toBeCloseTo(
        calcularX(raio, PLANTA_V4.yRotuloInferior),
        6,
      );
      expect(rotulo.xCentral).toBeCloseTo(calcularX(raio, rotulo.yCentral), 6);
    }
  });

  it('não sobrepõe nenhum par de assentos, considerando os retângulos girados', () => {
    const colisoes: string[] = [];

    for (let i = 0; i < planta.assentos.length; i += 1) {
      const a = planta.assentos[i];
      const formaA = cantos(
        a,
        MEDIDAS_ASSENTO[a.assento.layout.tipo === 'DUPLO' ? 'DUPLO' : 'SIMPLES']
          .retangulo,
      );

      for (let j = i + 1; j < planta.assentos.length; j += 1) {
        const b = planta.assentos[j];
        const formaB = cantos(
          b,
          MEDIDAS_ASSENTO[b.assento.layout.tipo === 'DUPLO' ? 'DUPLO' : 'SIMPLES']
            .retangulo,
        );

        if (retangulosSeCruzam(formaA, formaB)) {
          colisoes.push(
            `${a.coluna}${a.assento.layout.numero} x ${b.coluna}${b.assento.layout.numero}`,
          );
        }
      }
    }

    expect(colisoes).toEqual([]);
  });

  it('não encosta nenhuma etiqueta de fileira em assento', () => {
    const colisoes: string[] = [];
    const meia = PLANTA_V4.larguraRotulo / 2;

    for (const rotulo of planta.rotulos) {
      const posicoes = [
        { x: rotulo.xSuperior, y: rotulo.ySuperior },
        { x: rotulo.xCentral, y: rotulo.yCentral },
        { x: rotulo.xInferior, y: rotulo.yInferior },
      ];

      for (const posicao of posicoes) {
        const etiqueta: Ponto[] = [
          { x: posicao.x - meia, y: posicao.y - meia },
          { x: posicao.x + meia, y: posicao.y - meia },
          { x: posicao.x + meia, y: posicao.y + meia },
          { x: posicao.x - meia, y: posicao.y + meia },
        ];

        for (const item of planta.assentos) {
          const forma = cantos(
            item,
            MEDIDAS_ASSENTO[item.assento.layout.tipo === 'DUPLO' ? 'DUPLO' : 'SIMPLES']
              .retangulo,
          );
          if (retangulosSeCruzam(etiqueta, forma)) {
            colisoes.push(
              `${rotulo.fila}@${posicao.y.toFixed(1)} x ${item.coluna}${item.assento.layout.numero}`,
            );
          }
        }
      }
    }

    expect(colisoes).toEqual([]);
  });

  it('espelha ESQUERDO para baixo e DIREITO para cima', () => {
    const a1 = planta.assentos.find(
      (item) => item.coluna === 'A' && item.assento.layout.numero === 1,
    );
    const a12 = planta.assentos.find(
      (item) => item.coluna === 'A' && item.assento.layout.numero === 12,
    );
    const a23 = planta.assentos.find(
      (item) => item.coluna === 'A' && item.assento.layout.numero === 23,
    );

    expect(a1?.bloco).toBe('INFERIOR');
    expect(a12?.bloco).toBe('CENTRAL');
    expect(a23?.bloco).toBe('SUPERIOR');
  });

  it('representa o duplo com largura de simples e altura de 2 slots menos 5', () => {
    const duplo = MEDIDAS_ASSENTO.DUPLO;
    const simples = MEDIDAS_ASSENTO.SIMPLES;

    expect(spanAssento('DUPLO')).toBe(2);
    expect(spanAssento('SIMPLES')).toBe(1);
    expect(duplo.retangulo.x1 - duplo.retangulo.x0).toBe(
      simples.retangulo.x1 - simples.retangulo.x0,
    );
    expect(duplo.altura).toBe(2 * PLANTA_V4.passoVertical - 5);
  });

  it('gera o palco e o viewBox da referência', () => {
    expect(planta.largura).toBe(640);
    expect(planta.altura).toBe(960);
    expect(planta.palco.startsWith('M 0 30')).toBe(true);
    expect(planta.palco.endsWith('L 0 910 Z')).toBe(true);
    expect(planta.palcoLabelX).toBe(70);
    expect(planta.palcoLabelY).toBe(470);
  });
});

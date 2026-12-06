import { describe, expect, it } from 'vitest';
import type { LayoutAssentoDto, SetorAssento } from '@repo/utils';
import type { AssentoMapaView } from './assento-mapa.component';
import { PLANTA_V4, gerarPlanta } from './assento-planta.component.geometry';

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

function criarAssento(
  fila: string,
  numero: number,
  setor: SetorAssento,
  tipo: LayoutAssentoDto['tipo'] = 'SIMPLES',
  exibirNoMapa = true,
): AssentoMapaView {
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

function criarInventario(): AssentoMapaView[] {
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
    criarAssento('IMP', 1, 'IMPRENSA', 'SIMPLES', false),
    criarAssento('IMP', 2, 'IMPRENSA', 'SIMPLES', false),
  );

  return assentos;
}

const inventario = criarInventario();

describe('geometria da planta v4', () => {
  it('desenha os 388 lugares do mapa nas fileiras A-K', () => {
    const planta = gerarPlanta(inventario);

    expect(planta.assentos).toHaveLength(388);
    expect(planta.rotulos.map((rotulo) => rotulo.fila)).toEqual([
      'A',
      'B',
      'C',
      'D',
      'E',
      'F',
      'G',
      'H',
      'I',
      'J',
      'K',
    ]);
    expect(planta.largura).toBe(740);
    expect(planta.altura).toBe(920);
  });

  it('preserva a passagem entre as fileiras E e F', () => {
    const umaPorFileira = FILEIRAS.map(({ fila }) => criarAssento(fila, 1, 'ESQUERDO'));
    const planta = gerarPlanta(umaPorFileira);
    const x = (fila: string): number =>
      planta.assentos.find((item) => item.assento.layout.fila === fila)?.x ?? 0;

    const gapDE = x('E') - x('D');
    const gapEF = x('F') - x('E');

    expect(planta.assentos).toHaveLength(FILEIRAS.length);
    expect(gapEF).toBeGreaterThan(gapDE + 20);
  });

  it('abre espaço ao redor dos assentos duplos somente quando a planta gira', () => {
    const comDuplo = [
      criarAssento('A', 1, 'ESQUERDO'),
      criarAssento('A', 2, 'ESQUERDO', 'DUPLO'),
      criarAssento('A', 3, 'ESQUERDO'),
    ];
    const normal = gerarPlanta(comDuplo);
    const ysNormal = normal.assentos.map((item) => item.y).sort((a, b) => a - b);

    expect(ysNormal[1] - ysNormal[0]).toBeCloseTo(20, 6);
    expect(ysNormal[2] - ysNormal[1]).toBeCloseTo(20, 6);

    const girada = gerarPlanta(comDuplo, 90);
    const ysGirada = girada.assentos.map((item) => item.y).sort((a, b) => a - b);

    expect(ysGirada[1] - ysGirada[0]).toBeGreaterThan(20);
    expect(ysGirada[2] - ysGirada[1]).toBeGreaterThan(20);
  });

  it('mapeia os setores esquerdo, central e direito nos três blocos', () => {
    const planta = gerarPlanta(inventario);
    const porChave = new Map(
      planta.assentos.map((item) => [
        `${item.assento.layout.fila}:${item.assento.layout.numero}`,
        item,
      ]),
    );

    expect(porChave.get('A:1')?.bloco).toBe('SUPERIOR');
    expect(porChave.get('A:12')?.bloco).toBe('CENTRAL');
    expect(porChave.get('A:23')?.bloco).toBe('INFERIOR');
    expect(porChave.get('A:1')?.angulo).toBeLessThan(0);
    expect(porChave.get('A:23')?.angulo).toBeGreaterThan(0);
  });

  it('usa a curvatura e a rotação da v4', () => {
    const planta = gerarPlanta(inventario);
    const primeiro = planta.assentos.find(
      (item) => item.assento.layout.fila === 'A' && item.assento.layout.numero === 1,
    );
    const raio = PLANTA_V4.raioBase;
    const dy = primeiro ? primeiro.y - PLANTA_V4.centroY : 0;
    const xEsperado = PLANTA_V4.focoX + Math.sqrt(raio * raio - dy * dy);
    const anguloEsperado = (Math.asin(dy / raio) * 180) / Math.PI;

    expect(primeiro).toBeTruthy();
    expect(primeiro?.x).toBeCloseTo(xEsperado, 6);
    expect(primeiro?.angulo).toBeCloseTo(anguloEsperado, 6);
    expect(primeiro?.y).toBe(70);
  });

  it('mantém todas as poltronas dentro da área de desenho', () => {
    const planta = gerarPlanta(inventario);

    expect(
      planta.assentos.every(
        (item) =>
          item.x > 0 &&
          item.x < PLANTA_V4.largura &&
          item.y - 7.5 > 0 &&
          item.y + 7.5 < PLANTA_V4.altura,
      ),
    ).toBe(true);
  });

  it('não duplica chaves e gera coordenadas finitas', () => {
    const planta = gerarPlanta(inventario);
    const chaves = planta.assentos.map(
      (item) => `${item.assento.layout.fila}:${item.assento.layout.numero}`,
    );

    expect(new Set(chaves).size).toBe(chaves.length);
    expect(planta.assentos.every((item) => Number.isFinite(item.x))).toBe(true);
    expect(planta.assentos.every((item) => Number.isFinite(item.y))).toBe(true);
    expect(planta.assentos.every((item) => Number.isFinite(item.angulo))).toBe(true);
  });

  it('remove assentos fora do mapa, inclusive a imprensa', () => {
    const comOculto = [
      ...inventario,
      criarAssento('A', 99, 'ESQUERDO', 'SIMPLES', false),
    ];

    expect(gerarPlanta(comOculto).assentos).toHaveLength(388);
  });

  it('gera o palco à esquerda com a borda curva', () => {
    const planta = gerarPlanta(inventario);

    expect(planta.palco.startsWith('M 0 40')).toBe(true);
    expect(planta.palco.endsWith('L 0 880 Z')).toBe(true);
    expect(planta.palcoLabelX).toBe(70);
    expect(planta.palcoLabelY).toBe(460);
  });
});

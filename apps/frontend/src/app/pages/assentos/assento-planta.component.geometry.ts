import type { SetorAssento, TipoAssento } from '@repo/utils';
import type { AssentoMapaView } from './assento-mapa.component';

export type BlocoPlanta = 'SUPERIOR' | 'CENTRAL' | 'INFERIOR';

export interface AssentoPlantaPosicionado {
  assento: AssentoMapaView;
  x: number;
  y: number;
  angulo: number;
  bloco: BlocoPlanta;
  coluna: string;
  slot: number;
  span: number;
  raio: number;
}

export interface RotuloFileiraPlanta {
  fila: string;
  xSuperior: number;
  xCentral: number;
  xInferior: number;
  ySuperior: number;
  yCentral: number;
  yInferior: number;
}

export interface PlantaGerada {
  assentos: AssentoPlantaPosicionado[];
  rotulos: RotuloFileiraPlanta[];
  palco: string;
  palcoLabelX: number;
  palcoLabelY: number;
  largura: number;
  altura: number;
}

export interface RetanguloAssento {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export interface MedidasAssento {
  retangulo: RetanguloAssento;
  altura: number;
}

const P = 20;
const AISLE = 26;
const FP = 28;
const X0 = -790;
const R0 = 1100;
const RS = 1040;
const YC = 470;
const W = 640;
const H = 960;
const CAP_SUPERIOR = 13;
const CAP_CENTRAL = 14;
const CAP_INFERIOR = 14;

interface BlocoConfig {
  bloco: BlocoPlanta;
  setor: SetorAssento;
  y0: number;
  capacidade: number;
  regra: 'fim' | 'centro' | 'inicio';
}

const BLOCOS: readonly BlocoConfig[] = [
  {
    bloco: 'SUPERIOR',
    setor: 'DIREITO',
    y0: YC - 140 - AISLE - CAP_SUPERIOR * P,
    capacidade: CAP_SUPERIOR,
    regra: 'fim',
  },
  {
    bloco: 'CENTRAL',
    setor: 'CENTRAL',
    y0: YC - 140,
    capacidade: CAP_CENTRAL,
    regra: 'centro',
  },
  {
    bloco: 'INFERIOR',
    setor: 'ESQUERDO',
    y0: YC + 140 + AISLE,
    capacidade: CAP_INFERIOR,
    regra: 'inicio',
  },
];

export const PLANTA_V4 = {
  largura: W,
  altura: H,
  centroY: YC,
  focoX: X0,
  passoVertical: P,
  passoCorredor: AISLE,
  passoRaio: FP,
  raioBase: R0,
  raioPalco: RS,
  margemPalco: 440,
  capacidades: {
    SUPERIOR: CAP_SUPERIOR,
    CENTRAL: CAP_CENTRAL,
    INFERIOR: CAP_INFERIOR,
  } satisfies Record<BlocoPlanta, number>,
  ordemBlocos: ['SUPERIOR', 'CENTRAL', 'INFERIOR'] as const,
  y0s: {
    SUPERIOR: BLOCOS[0].y0,
    CENTRAL: BLOCOS[1].y0,
    INFERIOR: BLOCOS[2].y0,
  } satisfies Record<BlocoPlanta, number>,
  yRotuloSuperior: 22,
  yRotuloInferior: 940,
  deslocamentoRotuloCentral: 15,
  larguraRotulo: 22,
  alturaRotulo: 22,
  deslocamentoTextoRotulo: 4,
  palcoLabelX: 70,
  palcoLabelY: YC,
} as const;

export const MEDIDAS_ASSENTO: Record<'SIMPLES' | 'DUPLO', MedidasAssento> = {
  SIMPLES: {
    retangulo: { x0: -9, x1: 9.2, y0: -7.5, y1: 7.5 },
    altura: 15,
  },
  DUPLO: {
    retangulo: { x0: -9, x1: 9.2, y0: -17.5, y1: 17.5 },
    altura: 35,
  },
};

export function spanAssento(tipo: TipoAssento): number {
  return tipo === 'DUPLO' ? 2 : 1;
}

export function alturaAssento(tipo: TipoAssento): number {
  return MEDIDAS_ASSENTO[tipo === 'DUPLO' ? 'DUPLO' : 'SIMPLES'].altura;
}

function offset(regra: BlocoConfig['regra'], capacidade: number, slots: number): number {
  switch (regra) {
    case 'fim':
      return capacidade - slots;
    case 'centro':
      return (capacidade - slots) / 2;
    case 'inicio':
      return 0;
  }
}

export function gerarPlanta(assentos: readonly AssentoMapaView[]): PlantaGerada {
  const porFila = new Map<string, AssentoMapaView[]>();

  for (const assento of assentos) {
    if (!assento.layout.exibirNoMapa) {
      continue;
    }
    if (assento.layout.fila === 'IMP') {
      continue;
    }
    const fila = assento.layout.fila;
    const lista = porFila.get(fila) ?? [];
    lista.push(assento);
    porFila.set(fila, lista);
  }

  const filas = [...porFila.keys()].sort((a, b) => a.localeCompare(b));
  const posicionados: AssentoPlantaPosicionado[] = [];
  const rotulos: RotuloFileiraPlanta[] = [];

  filas.forEach((fila, indiceColuna) => {
    const raio = R0 + indiceColuna * FP;
    const assentosFila = porFila.get(fila) ?? [];
    let centralPrimeiroTopo: number | null = null;

    for (const config of BLOCOS) {
      const assentosBloco = assentosFila
        .filter((assento) => assento.layout.setor === config.setor)
        .sort((a, b) => a.layout.numero - b.layout.numero);
      const slots = assentosBloco.reduce(
        (total, assento) => total + spanAssento(assento.layout.tipo),
        0,
      );
      let slot = offset(config.regra, config.capacidade, slots);

      for (const assento of assentosBloco) {
        const span = spanAssento(assento.layout.tipo);
        const y = config.y0 + (slot + span / 2) * P;
        const dy = y - YC;
        const x = X0 + Math.sqrt(raio * raio - dy * dy);
        const angulo = (Math.asin(dy / raio) * 180) / Math.PI;

        if (config.bloco === 'CENTRAL') {
          const topo = y - alturaAssento(assento.layout.tipo) / 2;
          if (centralPrimeiroTopo === null || topo < centralPrimeiroTopo) {
            centralPrimeiroTopo = topo;
          }
        }

        posicionados.push({
          assento,
          x,
          y,
          angulo,
          bloco: config.bloco,
          coluna: fila,
          slot,
          span,
          raio,
        });

        slot += span;
      }
    }

    const yCentral =
      (centralPrimeiroTopo ?? YC) - PLANTA_V4.deslocamentoRotuloCentral;

    rotulos.push({
      fila,
      xSuperior: calcularX(raio, PLANTA_V4.yRotuloSuperior),
      xCentral: calcularX(raio, yCentral),
      xInferior: calcularX(raio, PLANTA_V4.yRotuloInferior),
      ySuperior: PLANTA_V4.yRotuloSuperior,
      yCentral,
      yInferior: PLANTA_V4.yRotuloInferior,
    });
  });

  return {
    assentos: posicionados,
    rotulos,
    palco: gerarPalco(),
    palcoLabelX: PLANTA_V4.palcoLabelX,
    palcoLabelY: PLANTA_V4.palcoLabelY,
    largura: W,
    altura: H,
  };
}

export function calcularX(raio: number, y: number): number {
  const dy = y - YC;
  return X0 + Math.sqrt(raio * raio - dy * dy);
}

function gerarPalco(): string {
  const pontos: string[] = [];

  for (let d = -PLANTA_V4.margemPalco; d <= PLANTA_V4.margemPalco; d += 40) {
    const x = X0 + Math.sqrt(RS * RS - d * d) - 8;
    pontos.push(`${x.toFixed(1)},${(YC + d).toFixed(1)}`);
  }

  return `M 0 ${YC - PLANTA_V4.margemPalco} L ${pontos.join(' L ')} L 0 ${YC + PLANTA_V4.margemPalco} Z`;
}

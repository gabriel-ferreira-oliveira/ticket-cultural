import type { SetorAssento } from '@repo/utils';
import type { AssentoMapaView } from './assento-mapa.component';

export type BlocoPlanta = 'SUPERIOR' | 'CENTRAL' | 'INFERIOR';

export interface AssentoPlantaPosicionado {
  assento: AssentoMapaView;
  x: number;
  y: number;
  angulo: number;
  bloco: BlocoPlanta;
  coluna: string;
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

const CENTRO_Y = 460;
const FOCO_X = -620;
const PASSO_VERTICAL = 20;
const PASSO_RAIO = 28;
const RAIO_BASE = 930;
const RAIO_PALCO = 880;
const CORREDOR_FILEIRAS = 26;
const INDICE_CORREDOR = 5;
const ESPACO_DUPLO = 10;
const DESLOCAMENTO_ROTULO_CENTRAL = 16;

export const PLANTA_V4 = {
  largura: 740,
  altura: 920,
  centroY: CENTRO_Y,
  focoX: FOCO_X,
  passoVertical: PASSO_VERTICAL,
  passoRaio: PASSO_RAIO,
  raioBase: RAIO_BASE,
  raioPalco: RAIO_PALCO,
  margemPalco: 40,
  corredorFileiras: CORREDOR_FILEIRAS,
  indiceCorredor: INDICE_CORREDOR,
  espacoDuplo: ESPACO_DUPLO,
  deslocamentoRotuloCentral: DESLOCAMENTO_ROTULO_CENTRAL,
  centrosBlocos: {
    SUPERIOR: 170,
    CENTRAL: CENTRO_Y,
    INFERIOR: 750,
  } satisfies Record<BlocoPlanta, number>,
  setores: {
    SUPERIOR: 'ESQUERDO',
    CENTRAL: 'CENTRAL',
    INFERIOR: 'DIREITO',
  } satisfies Record<BlocoPlanta, SetorAssento>,
  ordemBlocos: ['SUPERIOR', 'CENTRAL', 'INFERIOR'] as const,
  yRotuloSuperior: 18,
  yRotuloInferior: 902,
  larguraRotulo: 24,
  alturaRotulo: 24,
  deslocamentoTextoRotulo: 4,
  palcoLabelX: 70,
  palcoLabelY: CENTRO_Y,
} as const;

export function gerarPlanta(
  assentos: readonly AssentoMapaView[],
  rotacaoMapa = 0,
): PlantaGerada {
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
  const espacoDuplo =
    Math.abs(rotacaoMapa) % 180 === 0 ? 0 : PLANTA_V4.espacoDuplo;

  filas.forEach((fila, indiceColuna) => {
    const corredor = indiceColuna >= INDICE_CORREDOR ? CORREDOR_FILEIRAS : 0;
    const raio = RAIO_BASE + indiceColuna * PASSO_RAIO + corredor;
    const assentosFila = porFila.get(fila) ?? [];
    let centralPrimeiroY: number | null = null;

    for (const bloco of PLANTA_V4.ordemBlocos) {
      const setor = PLANTA_V4.setores[bloco];
      const assentosBloco = assentosFila
        .filter((assento) => assento.layout.setor === setor)
        .sort((a, b) => a.layout.numero - b.layout.numero);
      const centroBloco = PLANTA_V4.centrosBlocos[bloco];
      const posicoes: number[] = [];
      let acumulado = 0;

      assentosBloco.forEach((assento, indice) => {
        posicoes.push(acumulado);
        if (indice < assentosBloco.length - 1) {
          const proximo = assentosBloco[indice + 1];
          const extra =
            assento.layout.tipo === 'DUPLO' || proximo.layout.tipo === 'DUPLO'
              ? espacoDuplo
              : 0;
          acumulado += PASSO_VERTICAL + extra;
        }
      });

      const span = posicoes.length > 0 ? posicoes[posicoes.length - 1] : 0;
      const inicio = centroBloco - span / 2;

      assentosBloco.forEach((assento, indice) => {
        const y = inicio + posicoes[indice];
        const dy = y - CENTRO_Y;
        const x = FOCO_X + Math.sqrt(raio * raio - dy * dy);
        const angulo = (Math.asin(dy / raio) * 180) / Math.PI;

        if (bloco === 'CENTRAL' && indice === 0) {
          centralPrimeiroY = y;
        }

        posicionados.push({
          assento,
          x,
          y,
          angulo,
          bloco,
          coluna: fila,
        });
      });
    }

    const yCentral =
      (centralPrimeiroY ?? PLANTA_V4.centrosBlocos.CENTRAL) -
      PLANTA_V4.deslocamentoRotuloCentral;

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
    largura: PLANTA_V4.largura,
    altura: PLANTA_V4.altura,
  };
}

export function calcularX(raio: number, y: number): number {
  const dy = y - CENTRO_Y;
  return FOCO_X + Math.sqrt(raio * raio - dy * dy);
}

function gerarPalco(): string {
  const inicioY = CENTRO_Y - (PLANTA_V4.altura / 2 - PLANTA_V4.margemPalco);
  const fimY = CENTRO_Y + (PLANTA_V4.altura / 2 - PLANTA_V4.margemPalco);
  const pontos: string[] = [];

  for (let y = inicioY; y <= fimY; y += 30) {
    const dy = y - CENTRO_Y;
    const x = FOCO_X + Math.sqrt(RAIO_PALCO * RAIO_PALCO - dy * dy) - 6;
    pontos.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }

  return `M 0 ${inicioY} L ${pontos.join(' L ')} L 0 ${fimY} Z`;
}

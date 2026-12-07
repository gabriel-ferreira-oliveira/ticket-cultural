import { describe, expect, it } from 'vitest';
import type { AssentoTvDto, TipoAssento } from '@repo/utils';
import {
  REFERENCIA_PLATEIA,
  type ReferenciaAssento,
} from '../../pages/assentos/assento-planta.referencia';
import checkpoints from './referencia-tv-checkpoints-plateia.json';
import {
  construirQuadro,
  geometriaAssento,
  type TvPonto,
  type TvVista,
} from './tv-projecao';

type PontoCheckpoint = number[] | null;

interface VistaCheckpoint {
  viewBox: number[];
  assentos_desenhados: number;
  ordem_primeiros_5: string[];
  ordem_ultimos_5: string[];
  pontos: Record<string, PontoCheckpoint | PontoCheckpoint[]>;
  camera?: {
    c: number[];
    t: number[];
    f: number;
  };
}

interface Checkpoints {
  casos: Record<
    string,
    {
      bloco: string;
      lado: string;
      vistas: Record<string, VistaCheckpoint>;
    }
  >;
  grupo: {
    assentos: string[];
    vistas: Record<string, VistaCheckpoint>;
  };
  cenario: {
    ocupados: string[];
    bloqueados: string[];
  };
}

const dados = checkpoints as Checkpoints;
const porId = new Map(REFERENCIA_PLATEIA.map((assento) => [assento.id, assento]));

function assentosDaReferencia(): AssentoTvDto[] {
  const indisponiveis = new Set([
    ...dados.cenario.ocupados,
    ...dados.cenario.bloqueados,
  ]);
  return REFERENCIA_PLATEIA.map((assento) => ({
    identificacao: assento.id,
    fila: assento.fileira,
    numero: assento.numero,
    tipo: (assento.cadeirante
      ? 'CADEIRANTE'
      : assento.span === 2
        ? 'DUPLO'
        : 'SIMPLES') as TipoAssento,
    disponivel: !indisponiveis.has(assento.id),
  }));
}

function assentoObrigatorio(id: string): ReferenciaAssento {
  const assento = porId.get(id);
  if (!assento) throw new Error(`Assento ${id} ausente na referência`);
  return assento;
}

function compararPonto(
  atual: TvPonto | null,
  esperado: PontoCheckpoint,
  contexto: string,
): void {
  if (esperado === null) {
    expect(atual, contexto).toBeNull();
    return;
  }
  expect(atual, contexto).not.toBeNull();
  expect(Math.abs((atual as TvPonto).x - esperado[0]), contexto).toBeLessThanOrEqual(
    0.5,
  );
  expect(Math.abs((atual as TvPonto).y - esperado[1]), contexto).toBeLessThanOrEqual(
    0.5,
  );
}

function compararVista(
  vista: TvVista,
  id: string,
  check: VistaCheckpoint,
  selecionados: ReadonlySet<string>,
): void {
  const assento = assentoObrigatorio(id);
  const quadro = construirQuadro(
    vista,
    assentosDaReferencia(),
    selecionados,
    assento,
  );

  expect(quadro.viewBox).toHaveLength(4);
  check.viewBox.forEach((valor, indice) => {
    expect(
      Math.abs(quadro.viewBox[indice] - valor),
      `${vista} viewBox[${indice}]`,
    ).toBeLessThanOrEqual(0.5);
  });
  expect(quadro.assentosDesenhados, `${vista} assentos`).toBe(
    check.assentos_desenhados,
  );
  expect(quadro.ordem.slice(0, 5), `${vista} primeiros`).toEqual(
    check.ordem_primeiros_5,
  );
  expect(quadro.ordem.slice(-5), `${vista} últimos`).toEqual(
    check.ordem_ultimos_5,
  );
  expect(quadro.viewBox[2] / quadro.viewBox[3], `${vista} proporção`).toBeCloseTo(
    2,
    5,
  );

  const cushion = geometriaAssento(assento).cushion.map((ponto) =>
    quadro.projetar(ponto),
  );
  const esperadoCushion = check.pontos['cushion_sel'] as PontoCheckpoint[];
  cushion.forEach((ponto, indice) => {
    compararPonto(ponto, esperadoCushion[indice], `${vista} cushion[${indice}]`);
  });
  compararPonto(
    quadro.projetar([0, 470 - 440, 3]),
    check.pontos['palco_v0'] as PontoCheckpoint,
    `${vista} palco`,
  );
  if (check.pontos['parede_v2'] !== undefined) {
    compararPonto(
      quadro.projetar([0, 470 + 440, 170]),
      check.pontos['parede_v2'] as PontoCheckpoint,
      `${vista} parede`,
    );
  }
  if (check.camera) {
    expect(quadro.camera).toBeDefined();
    check.camera.c.forEach((valor, indice) => {
      expect(
        Math.abs((quadro.camera?.c[indice] ?? 0) - valor),
        `${vista} camera.c[${indice}]`,
      ).toBeLessThanOrEqual(0.5);
    });
    check.camera.t.forEach((valor, indice) => {
      expect(
        Math.abs((quadro.camera?.t[indice] ?? 0) - valor),
        `${vista} camera.t[${indice}]`,
      ).toBeLessThanOrEqual(0.5);
    });
    expect(quadro.camera?.f).toBe(check.camera.f);
  }
}

describe('motor de projeção da TV', () => {
  it('confere os três casos de referência nas vistas da playlist', () => {
    for (const id of ['D6', 'G18', 'H32']) {
      const caso = dados.casos[id];
      for (const vista of [
        'mapa_2d',
        'da_poltrona',
        'de_tras',
      ] as const) {
        compararVista(vista, id, caso.vistas[vista], new Set([id]));
      }
    }
  });

  it('confere o grupo G18/G19/G20 nas cinco vistas ambientes', () => {
    const selecionados = new Set(dados.grupo.assentos);
    for (const [vista, check] of Object.entries(dados.grupo.vistas)) {
      compararVista(vista as TvVista, 'G18', check, selecionados);
    }
  });

  it('mantém a orientação da plateia nos casos de referência', () => {
    expect(dados.casos['D6'].bloco).toBe('INFERIOR');
    expect(dados.casos['D6'].lado).toBe('esquerda');
    expect(dados.casos['G18'].bloco).toBe('CENTRAL');
    expect(dados.casos['G18'].lado).toBe('centro');
    expect(dados.casos['H32'].bloco).toBe('SUPERIOR');
    expect(dados.casos['H32'].lado).toBe('direita');
  });

  it('não desenha o próprio assento na vista da poltrona', () => {
    const quadro = construirQuadro(
      'da_poltrona',
      assentosDaReferencia(),
      new Set(['D6']),
      assentoObrigatorio('D6'),
    );
    expect(quadro.ordem).not.toContain('D6');
    expect(quadro.camera?.c[0]).toBeCloseTo(assentoObrigatorio('D6').x - 2, 5);
  });

  it('desenha a parede só na perspectiva', () => {
    const perspectiva = construirQuadro(
      'de_tras',
      assentosDaReferencia(),
      new Set(['D6']),
      assentoObrigatorio('D6'),
    );
    expect(
      perspectiva.poligonos.some((poligono) => poligono.fill === '#171a2e'),
    ).toBe(true);

    const mapa = construirQuadro(
      'mapa_2d',
      assentosDaReferencia(),
      new Set(['D6']),
      assentoObrigatorio('D6'),
    );
    expect(
      mapa.poligonos.some((poligono) => poligono.fill === '#171a2e'),
    ).toBe(false);
  });

  it('desenha 388 assentos e usa o duplo no eixo y', () => {
    const quadro = construirQuadro(
      'mapa_2d',
      assentosDaReferencia(),
      new Set(),
    );
    expect(quadro.assentosDesenhados).toBe(388);
    const duplo = REFERENCIA_PLATEIA.find((assento) => assento.span === 2);
    expect(duplo).toBeTruthy();
    const geometria = geometriaAssento(duplo as ReferenciaAssento);
    expect(geometria.y1 - geometria.y0).toBe(40);
  });
});

import type { AssentoTvDto } from '@repo/utils';
import {
  REFERENCIA_PLATEIA,
  type ReferenciaAssento,
} from '../../pages/assentos/assento-planta.referencia';

export type TvVista =
  | 'mapa_2d'
  | 'isometrica'
  | 'do_palco'
  | 'lateral'
  | 'da_plateia'
  | 'da_poltrona'
  | 'de_tras';

export interface TvPonto {
  x: number;
  y: number;
}

export interface TvPoligono {
  pontos: TvPonto[];
  fill: string;
  stroke?: string;
  strokeWidth?: number;
}

export interface TvTexto {
  x: number;
  y: number;
  texto: string;
  tamanho: number;
  peso: number;
  cor: string;
  espacamento?: number;
  ancora?: 'start' | 'center' | 'end';
}

export interface TvDestaque {
  assentoId: string;
  centro: TvPonto;
  raio: number;
}

export interface TvQuadro {
  vista: TvVista;
  viewBox: [number, number, number, number];
  poligonos: TvPoligono[];
  textos: TvTexto[];
  destaques: TvDestaque[];
  assentosDesenhados: number;
  ordem: string[];
  camera?: {
    c: [number, number, number];
    t: [number, number, number];
    f: number;
  };
  projetar: (ponto: [number, number, number]) => TvPonto | null;
}

const FIL = 'ABCDEFGHIJK';
export const TV_YC = 470;
export const TV_X0 = -790;
export const TV_RS = 1040;
export const TV_R0 = 1100;
export const TV_FP = 28;
export const TV_STEP_E = 6;
export const TV_FOCAL = 1150;
export const TV_NEAR = 4;
export const TV_SEAT_NEAR = 8;

export const TV_MAXX = Math.max(
  ...REFERENCIA_PLATEIA.map((assento) => assento.x),
);
export const TV_HALF = Math.max(
  ...REFERENCIA_PLATEIA.map((assento) => Math.abs(assento.y - TV_YC)),
);

export const TV_VISTAS: Record<
  'mapa_2d' | 'isometrica' | 'do_palco' | 'lateral' | 'da_plateia',
  { yaw: number; pitch: number }
> = {
  mapa_2d: { yaw: 0, pitch: 90 },
  isometrica: { yaw: -45, pitch: 35 },
  do_palco: { yaw: -90, pitch: 30 },
  lateral: { yaw: 0, pitch: 22 },
  da_plateia: { yaw: 90, pitch: 32 },
};

const STAGE: [number, number, number][] = [
  [0, TV_YC - 440, 3],
  ...Array.from({ length: 23 }, (_, index) => {
    const d = -440 + index * 40;
    return [
      TV_X0 + Math.sqrt(TV_RS ** 2 - d * d) - 8,
      TV_YC + d,
      3,
    ] as [number, number, number];
  }),
  [0, TV_YC + 440, 3],
];

const WALL: [number, number, number][] = [
  [0, TV_YC - 440, 3],
  [0, TV_YC + 440, 3],
  [0, TV_YC + 440, 170],
  [0, TV_YC - 440, 170],
];

interface Camera {
  c: [number, number, number];
  t: [number, number, number];
  f: number;
}

interface GeometriaAssento {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  e: number;
  cushion: [number, number, number][];
  back: [number, number, number][];
}

function sub(
  a: [number, number, number],
  b: [number, number, number],
): [number, number, number] {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function dot(a: [number, number, number], b: [number, number, number]): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function nrm(a: [number, number, number]): [number, number, number] {
  const tamanho = Math.hypot(...a);
  return [a[0] / tamanho, a[1] / tamanho, a[2] / tamanho];
}

function cross(
  a: [number, number, number],
  b: [number, number, number],
): [number, number, number] {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

export function indiceFileira(fileira: string): number {
  return FIL.indexOf(fileira);
}

export function geometriaAssento(assento: ReferenciaAssento): GeometriaAssento {
  const x = assento.x;
  const y = assento.y;
  const e = indiceFileira(assento.fileira) * TV_STEP_E;
  const hy = assento.span * 10;
  const hc = hy - 3.5;
  return {
    x0: x - 14,
    x1: x + 14,
    y0: y - hy,
    y1: y + hy,
    e,
    cushion: [
      [x - 10, y - hc, e + 4],
      [x + 4, y - hc, e + 4],
      [x + 4, y + hc, e + 4],
      [x - 10, y + hc, e + 4],
    ],
    back: [
      [x + 4, y - hc, e + 4],
      [x + 4, y + hc, e + 4],
      [x + 7, y + hc, e + 19],
      [x + 7, y - hc, e + 19],
    ],
  };
}

function cameraPoltrona(assento: ReferenciaAssento): Camera {
  return {
    c: [assento.x - 2, assento.y, indiceFileira(assento.fileira) * TV_STEP_E + 30],
    t: [130, TV_YC, 45],
    f: TV_FOCAL,
  };
}

function cameraTras(assento: ReferenciaAssento): Camera {
  const l = Math.max(
    -1,
    Math.min(1, (assento.y - TV_YC) / TV_HALF),
  );
  return {
    c: [Math.round(TV_MAXX + 414), TV_YC + l * 300, 200],
    t: [150, TV_YC + l * 60, 25],
    f: TV_FOCAL,
  };
}

function projetorOrtografico(yaw: number, pitch: number) {
  const th = (yaw * Math.PI) / 180;
  const ph = (pitch * Math.PI) / 180;
  const ys = Math.sin(th);
  const yc = Math.cos(th);
  const ps = Math.sin(ph);
  const pc = Math.cos(ph);
  return (ponto: [number, number, number]): TvPonto => {
    const dx = ponto[0] - 380;
    const dy = ponto[1] - TV_YC;
    return {
      x: dx * yc - dy * ys,
      y: (dx * ys + dy * yc) * ps - ponto[2] * pc,
    };
  };
}

function projetorPerspectivo(camera: Camera) {
  const frente = nrm(sub(camera.t, camera.c));
  const direita = nrm([-frente[1], frente[0], 0]);
  const cima = cross(frente, direita);
  return (ponto: [number, number, number]): TvPonto | null => {
    const v = sub(ponto, camera.c);
    const z = dot(v, frente);
    if (z < TV_NEAR) return null;
    return {
      x: (dot(v, direita) / z) * camera.f,
      y: -(dot(v, cima) / z) * camera.f,
    };
  };
}

function poligono(
  pontos: [number, number, number][],
  projetar: (ponto: [number, number, number]) => TvPonto | null,
  fill: string,
  stroke?: string,
  strokeWidth?: number,
): TvPoligono | null {
  const projetados: TvPonto[] = [];
  for (const ponto of pontos) {
    const projetado = projetar(ponto);
    if (!projetado) return null;
    projetados.push(projetado);
  }
  return { pontos: projetados, fill, stroke, strokeWidth };
}

function limitesDosPontos(
  pontos: TvPonto[],
  bb: [number, number, number, number],
): void {
  for (const ponto of pontos) {
    bb[0] = Math.min(bb[0], ponto.x);
    bb[1] = Math.min(bb[1], ponto.y);
    bb[2] = Math.max(bb[2], ponto.x);
    bb[3] = Math.max(bb[3], ponto.y);
  }
}

function viewBoxOrtografico(
  bb: [number, number, number, number],
): [number, number, number, number] {
  let w = bb[2] - bb[0] + 50;
  let h = bb[3] - bb[1] + 50;
  if (w / h < 2) {
    w = h * 2;
  } else {
    h = w / 2;
  }
  return [
    (bb[0] + bb[2]) / 2 - w / 2,
    (bb[1] + bb[3]) / 2 - h / 2,
    w,
    h,
  ];
}

export function construirQuadro(
  vista: TvVista,
  assentos: readonly AssentoTvDto[],
  selecionados: ReadonlySet<string>,
  assentoFoco?: ReferenciaAssento,
): TvQuadro {
  const porId = new Map(assentos.map((assento) => [assento.identificacao, assento]));
  const perspectiva = vista === 'da_poltrona' || vista === 'de_tras';
  if (perspectiva && !assentoFoco) {
    return construirQuadro('mapa_2d', assentos, selecionados);
  }
  if (vista === 'da_poltrona' || vista === 'de_tras') {
    const camera =
      vista === 'da_poltrona'
        ? cameraPoltrona(assentoFoco as ReferenciaAssento)
        : cameraTras(assentoFoco as ReferenciaAssento);
    return construirPerspectiva(vista, camera, selecionados, porId);
  }
  return construirOrtografica(vista, TV_VISTAS[vista], selecionados, porId);
}

export function construirQuadroAngulos(
  vista: Exclude<TvVista, 'da_poltrona' | 'de_tras'>,
  yaw: number,
  pitch: number,
  assentos: readonly AssentoTvDto[],
  selecionados: ReadonlySet<string>,
): TvQuadro {
  const porId = new Map(assentos.map((assento) => [assento.identificacao, assento]));
  return construirOrtografica(vista, { yaw, pitch }, selecionados, porId);
}

function construirOrtografica(
  vista: Exclude<TvVista, 'da_poltrona' | 'de_tras'>,
  parametros: { yaw: number; pitch: number },
  selecionados: ReadonlySet<string>,
  porId: ReadonlyMap<string, AssentoTvDto>,
): TvQuadro {
  const projetarBase = projetorOrtografico(parametros.yaw, parametros.pitch);
  const bb: [number, number, number, number] = [1e9, 1e9, -1e9, -1e9];
  const projetar = (ponto: [number, number, number]): TvPonto => {
    const projetado = projetarBase(ponto);
    limitesDosPontos([projetado], bb);
    return projetado;
  };

  const th = (parametros.yaw * Math.PI) / 180;
  const ys = Math.sin(th);
  const yc = Math.cos(th);
  const flat = parametros.pitch > 88;
  const itens: {
    key: number;
    id: string | null;
    poligonos: TvPoligono[];
    textos: TvTexto[];
  }[] = [];

  for (const referencia of REFERENCIA_PLATEIA) {
    const g = geometriaAssento(referencia);
    const x = referencia.x;
    const y = referencia.y;
    const key = (x - 380) * ys + (y - TV_YC) * yc;
    const vis = [-ys > 0.01, ys > 0.01, -yc > 0.01, yc > 0.01];
    const faces: [number, number, number][][] = [
      [
        [g.x0, g.y0, g.e - 6],
        [g.x0, g.y1, g.e - 6],
        [g.x0, g.y1, g.e],
        [g.x0, g.y0, g.e],
      ],
      [
        [g.x1, g.y1, g.e - 6],
        [g.x1, g.y0, g.e - 6],
        [g.x1, g.y0, g.e],
        [g.x1, g.y1, g.e],
      ],
      [
        [g.x1, g.y0, g.e - 6],
        [g.x0, g.y0, g.e - 6],
        [g.x0, g.y0, g.e],
        [g.x1, g.y0, g.e],
      ],
      [
        [g.x0, g.y1, g.e - 6],
        [g.x1, g.y1, g.e - 6],
        [g.x1, g.y1, g.e],
        [g.x0, g.y1, g.e],
      ],
    ];
    const poligonos: TvPoligono[] = [];
    if (!flat) {
      faces.forEach((face, indice) => {
        if (!vis[indice]) return;
        const faceProjetada = poligono(
          face,
          projetar,
          indice < 2 ? '#303b5c' : '#27304d',
          'rgba(255,255,255,.05)',
          0.5,
        );
        if (faceProjetada) poligonos.push(faceProjetada);
      });
    }
    const disponivel = porId.get(referencia.id)?.disponivel !== false;
    const selecionado = selecionados.has(referencia.id);
    const cc = selecionado
      ? '#fbbf24'
      : disponivel
        ? '#f3f4f8'
        : '#4a5368';
    const cb = selecionado
      ? '#d4960a'
      : disponivel
        ? '#c4c9d8'
        : '#353d50';
    const tile = poligono(
      [
        [g.x0, g.y0, g.e],
        [g.x1, g.y0, g.e],
        [g.x1, g.y1, g.e],
        [g.x0, g.y1, g.e],
      ],
      projetar,
      '#1d2640',
    );
    const cushion = poligono(
      g.cushion,
      projetar,
      cc,
      'rgba(0,0,0,.35)',
      0.6,
    );
    const back = poligono(g.back, projetar, cb, 'rgba(0,0,0,.35)', 0.6);
    if (tile) poligonos.push(tile);
    if (cushion) poligonos.push(cushion);
    if (back) poligonos.push(back);
    itens.push({ key, id: referencia.id, poligonos, textos: [] });
  }

  const palco = poligono(STAGE, projetar, '#2a3350', '#3b466a', 1);
  const palcoTextoPonto = projetar([110, TV_YC, 3]);
  const palcoTexto: TvTexto = {
    x: palcoTextoPonto.x,
    y: palcoTextoPonto.y,
    texto: 'PALCO',
    tamanho: 24,
    peso: 700,
    cor: '#8c97b8',
    espacamento: 3,
    ancora: 'center',
  };
  itens.push({
    key: (130 - 380) * ys,
    id: null,
    poligonos: palco ? [palco] : [],
    textos: [palcoTexto],
  });
  itens.sort((a, b) => a.key - b.key);

  const textos: TvTexto[] = [];
  if (flat) {
    for (let fi = 0; fi < FIL.length; fi += 1) {
      for (const yy of [22, 940]) {
        const x = TV_X0 + Math.sqrt((TV_R0 + fi * TV_FP) ** 2 - (yy - TV_YC) ** 2);
        const ponto = projetar([x, yy, 0]);
        textos.push({
          x: ponto.x,
          y: ponto.y + 4,
          texto: FIL[fi],
          tamanho: 13,
          peso: 700,
          cor: '#aab1c5',
          ancora: 'center',
        });
      }
    }
  }

  const poligonos = itens.flatMap((item) => item.poligonos);
  const textosDosItens = itens.flatMap((item) => item.textos);
  const destaques = calcularDestaques(selecionados, projetar);
  return {
    vista,
    viewBox: viewBoxOrtografico(bb),
    poligonos,
    textos: [...textosDosItens, ...textos],
    destaques,
    assentosDesenhados: itens.filter((item) => item.id).length,
    ordem: itens
      .map((item) => item.id)
      .filter((id): id is string => id !== null),
    projetar,
  };
}

function construirPerspectiva(
  vista: 'da_poltrona' | 'de_tras',
  camera: Camera,
  selecionados: ReadonlySet<string>,
  porId: ReadonlyMap<string, AssentoTvDto>,
): TvQuadro {
  const fw = nrm(sub(camera.t, camera.c));
  const projetarBase = projetorPerspectivo(camera);
  const projetar = (ponto: [number, number, number]): TvPonto | null =>
    projetarBase(ponto);

  const itens: {
    key: number;
    id: string | null;
    poligonos: TvPoligono[];
  }[] = [];

  for (const referencia of REFERENCIA_PLATEIA) {
    const g = geometriaAssento(referencia);
    const z = dot(sub([referencia.x, referencia.y, g.e], camera.c), fw);
    if (z < TV_SEAT_NEAR) continue;
    const vis = [
      camera.c[0] < g.x0,
      camera.c[0] > g.x1,
      camera.c[1] < g.y0,
      camera.c[1] > g.y1,
    ];
    const faces: [number, number, number][][] = [
      [
        [g.x0, g.y0, g.e - 6],
        [g.x0, g.y1, g.e - 6],
        [g.x0, g.y1, g.e],
        [g.x0, g.y0, g.e],
      ],
      [
        [g.x1, g.y1, g.e - 6],
        [g.x1, g.y0, g.e - 6],
        [g.x1, g.y0, g.e],
        [g.x1, g.y1, g.e],
      ],
      [
        [g.x1, g.y0, g.e - 6],
        [g.x0, g.y0, g.e - 6],
        [g.x0, g.y0, g.e],
        [g.x1, g.y0, g.e],
      ],
      [
        [g.x0, g.y1, g.e - 6],
        [g.x1, g.y1, g.e - 6],
        [g.x1, g.y1, g.e],
        [g.x0, g.y1, g.e],
      ],
    ];
    const poligonos: TvPoligono[] = [];
    faces.forEach((face, indice) => {
      if (!vis[indice]) return;
      const faceProjetada = poligono(
        face,
        projetar,
        indice < 2 ? '#303b5c' : '#27304d',
        'rgba(255,255,255,.05)',
        0.5,
      );
      if (faceProjetada) poligonos.push(faceProjetada);
    });
    const disponivel = porId.get(referencia.id)?.disponivel !== false;
    const selecionado = selecionados.has(referencia.id);
    const cc = selecionado
      ? '#fbbf24'
      : disponivel
        ? '#f3f4f8'
        : '#4a5368';
    const cb = selecionado
      ? '#d4960a'
      : disponivel
        ? '#c4c9d8'
        : '#353d50';
    const tile = poligono(
      [
        [g.x0, g.y0, g.e],
        [g.x1, g.y0, g.e],
        [g.x1, g.y1, g.e],
        [g.x0, g.y1, g.e],
      ],
      projetar,
      '#1d2640',
    );
    const cushion = poligono(
      g.cushion,
      projetar,
      cc,
      'rgba(0,0,0,.35)',
      0.6,
    );
    const back = poligono(g.back, projetar, cb, 'rgba(0,0,0,.35)', 0.6);
    if (tile) poligonos.push(tile);
    if (cushion) poligonos.push(cushion);
    if (back) poligonos.push(back);
    itens.push({ key: -z, id: referencia.id, poligonos });
  }

  itens.sort((a, b) => a.key - b.key);
  const parede = poligono(WALL, projetar, '#171a2e', '#2d3350', 1);
  const palco = poligono(STAGE, projetar, '#2a3350', '#3b466a', 1);
  const poligonos = [
    ...(parede ? [parede] : []),
    ...(palco ? [palco] : []),
    ...itens.flatMap((item) => item.poligonos),
  ];
  const destaques = calcularDestaques(selecionados, projetar);
  return {
    vista,
    viewBox: [-1000, -500, 2000, 1000],
    poligonos,
    textos: [],
    destaques,
    assentosDesenhados: itens.length,
    ordem: itens
      .map((item) => item.id)
      .filter((id): id is string => id !== null),
    camera: {
      c: camera.c,
      t: camera.t,
      f: camera.f,
    },
    projetar,
  };
}

function calcularDestaques(
  selecionados: ReadonlySet<string>,
  projetar: (ponto: [number, number, number]) => TvPonto | null,
): TvDestaque[] {
  const destaques: TvDestaque[] = [];
  for (const referencia of REFERENCIA_PLATEIA) {
    if (!selecionados.has(referencia.id)) continue;
    const g = geometriaAssento(referencia);
    const centros = g.cushion.map((ponto) => projetar(ponto));
    if (centros.some((ponto) => ponto === null)) continue;
    const centro = {
      x:
        (centros[0] as TvPonto).x +
        ((centros[1] as TvPonto).x - (centros[0] as TvPonto).x) / 2,
      y:
        (centros[0] as TvPonto).y +
        ((centros[2] as TvPonto).y - (centros[0] as TvPonto).y) / 2,
    };
    const largura = Math.abs(
      (centros[1] as TvPonto).x - (centros[0] as TvPonto).x,
    );
    destaques.push({
      assentoId: referencia.id,
      centro,
      raio: Math.max(8, largura / 2 + 4),
    });
  }
  return destaques;
}

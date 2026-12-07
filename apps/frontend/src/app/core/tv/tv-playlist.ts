import type { TvVista } from './tv-projecao';
import { TV_HALF, TV_YC } from './tv-projecao';

export const TV_INTERVALO_VISTA_MS = 8000;
export const TV_DURACAO_TRANSICAO_MS = 1400;
export const TV_FADE_MS = 300;

export const TV_VISTAS_COM_PERSPECTIVA: readonly TvVista[] = [
  'mapa_2d',
  'da_poltrona',
  'de_tras',
];

export const TV_VISTAS_AMBIENTE: readonly TvVista[] = [
  'mapa_2d',
  'isometrica',
  'do_palco',
  'lateral',
  'da_plateia',
];

export const TV_ROTULOS: Record<TvVista, string> = {
  mapa_2d: 'Mapa 2D',
  isometrica: 'Isométrica',
  do_palco: 'Do palco',
  lateral: 'Lateral',
  da_plateia: 'Da plateia',
  da_poltrona: 'Vista da poltrona',
  de_tras: 'Vista de trás do teatro',
};

export function playlistPara(selecaoAtual: readonly string[]): TvVista[] {
  return selecaoAtual.length === 1
    ? [...TV_VISTAS_COM_PERSPECTIVA]
    : [...TV_VISTAS_AMBIENTE];
}

export function assinaturaSelecao(selecao: readonly string[]): string {
  return [...selecao].sort().join('|');
}

export function vistaEhPerspectiva(vista: TvVista): boolean {
  return vista === 'da_poltrona' || vista === 'de_tras';
}

export function proximaVista(
  playlist: readonly TvVista[],
  atual: TvVista,
): TvVista {
  const indice = playlist.indexOf(atual);
  if (indice < 0) return playlist[0] ?? 'mapa_2d';
  return playlist[(indice + 1) % playlist.length] ?? 'mapa_2d';
}

export function ladoDoAssento(y: number): string {
  const l = Math.max(-1, Math.min(1, (y - TV_YC) / TV_HALF));
  if (l > 1 / 3) return 'lado esquerdo';
  if (l < -1 / 3) return 'lado direito';
  return 'centro';
}

interface AssentoIdentificado {
  fileira: string;
  numero: number;
}

function decompor(id: string): AssentoIdentificado | null {
  const match = /^([A-K])(\d+)$/.exec(id);
  if (!match) return null;
  return { fileira: match[1], numero: Number(match[2]) };
}

export function descreverSelecao(ids: readonly string[]): string {
  const assentos = ids
    .map(decompor)
    .filter((assento): assento is AssentoIdentificado => assento !== null)
    .sort((a, b) =>
      a.fileira === b.fileira
        ? a.numero - b.numero
        : a.fileira.localeCompare(b.fileira),
    );

  if (assentos.length === 0) return 'Nenhum assento em seleção';
  if (assentos.length === 1) {
    return `Fileira ${assentos[0].fileira} · assento ${assentos[0].numero}`;
  }

  const mesmaFileira = assentos.every(
    (assento) => assento.fileira === assentos[0].fileira,
  );
  if (mesmaFileira) {
    const numeros = assentos.map((assento) => assento.numero);
    const consecutivos = numeros.every(
      (numero, indice) => indice === 0 || numero === numeros[indice - 1] + 1,
    );
    if (consecutivos) {
      return `Fileira ${assentos[0].fileira} · assentos ${numeros[0]} a ${
        numeros[numeros.length - 1]
      }`;
    }
    const lista =
      numeros.length === 2
        ? `${numeros[0]} e ${numeros[1]}`
        : `${numeros.slice(0, -1).join(', ')} e ${numeros[numeros.length - 1]}`;
    return `Fileira ${assentos[0].fileira} · assentos ${lista}`;
  }

  const lista = assentos.map(
    (assento) => `${assento.fileira}${assento.numero}`,
  );
  return `Assentos ${lista.slice(0, -1).join(', ')} e ${lista[lista.length - 1]}`;
}

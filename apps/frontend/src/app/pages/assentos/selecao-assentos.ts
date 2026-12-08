import type { AssentoMapaView } from './assento-mapa.component';

export type ResultadoSelecao = ReadonlySet<string> | null;

export function alternarSelecao(
  atuais: ReadonlySet<string>,
  assentoId: string,
  limite: number | null = null,
  substituir: string | null = null,
): ResultadoSelecao {
  const proximos = new Set(atuais);
  if (proximos.has(assentoId)) {
    proximos.delete(assentoId);
    return proximos;
  }

  if (limite !== null && proximos.size >= limite) {
    if (!substituir || !proximos.has(substituir)) {
      return null;
    }
    proximos.delete(substituir);
  }

  proximos.add(assentoId);
  return proximos;
}

export function selecionarIntervalo(
  assentos: readonly AssentoMapaView[],
  atuais: ReadonlySet<string>,
  ultimoSelecionado: string | null,
  assentoId: string,
  limite: number | null = null,
): ResultadoSelecao {
  if (!ultimoSelecionado || ultimoSelecionado === assentoId) {
    return alternarSelecao(atuais, assentoId, limite);
  }

  const ordenados = assentos
    .map((assento) => assento.assentoId)
    .filter((id): id is string => id !== null);
  const inicio = ordenados.indexOf(ultimoSelecionado);
  const fim = ordenados.indexOf(assentoId);
  if (inicio < 0 || fim < 0) {
    return alternarSelecao(atuais, assentoId, limite);
  }

  const [menor, maior] = inicio < fim ? [inicio, fim] : [fim, inicio];
  const proximos = new Set(atuais);
  for (const id of ordenados.slice(menor, maior + 1)) {
    proximos.add(id);
  }

  if (limite !== null && proximos.size > limite) {
    return null;
  }

  return proximos;
}

export function selecionarFileira(
  assentos: readonly AssentoMapaView[],
  atuais: ReadonlySet<string>,
  fila: string,
  limite: number | null = null,
): ResultadoSelecao {
  const ids = assentos
    .filter(
      (assento) =>
        assento.layout.fila === fila &&
        assento.situacao === 'DISPONIVEL' &&
        assento.assentoId !== null,
    )
    .map((assento) => assento.assentoId as string);

  if (ids.length === 0) {
    return atuais;
  }

  const todosSelecionados = ids.every((id) => atuais.has(id));
  const proximos = new Set(atuais);
  for (const id of ids) {
    if (todosSelecionados) {
      proximos.delete(id);
    } else {
      proximos.add(id);
    }
  }

  if (
    !todosSelecionados &&
    limite !== null &&
    proximos.size > limite
  ) {
    return null;
  }

  return proximos;
}

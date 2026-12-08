import type { TipoAssento } from "./assentos";

export interface EventoAtivoTvDto {
  id: string;
  titulo: string;
  descricao: string | null;
  inicio: string;
  fim: string;
  sala: string;
  demo: boolean;
}

export interface AssentoTvDto {
  identificacao: string;
  fila: string;
  numero: number;
  tipo: TipoAssento;
  disponivel: boolean;
}

export interface DestaqueTvDto {
  /** União dos destaques de todos os guichês, para o amarelo. */
  assentos: string[];
  /** Grupo do guichê que mudou por último, usado pela playlist. */
  selecaoAtual: string[];
  atualizadoEm: string;
}

export interface MapaPublicoTvDto {
  evento: EventoAtivoTvDto | null;
  assentos: AssentoTvDto[];
  destaques: DestaqueTvDto;
  atualizadoEm: string;
}

export interface DestacarAssentosTvDto {
  assentoIds: string[];
}

export interface TvStreamDestaqueDto extends DestaqueTvDto {
  eventoId: string;
}

export type TvStreamEventName = "snapshot" | "mapa" | "destaque" | "ping";

export const TV_LIMITE_ASSENTOS = 5;
export const TV_LIMITE_USUARIOS = 4;
export const TV_DESTAQUE_TTL_MS = 10_000;
export const TV_DESTAQUE_RENOVACAO_MS = 5_000;
export const TV_RATE_LIMIT_POR_SEGUNDO = 5;

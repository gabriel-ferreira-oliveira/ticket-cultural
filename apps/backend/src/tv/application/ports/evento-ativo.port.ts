import type { EventoAtivoTvDto } from '@repo/utils';

export interface EventoAtivoPort {
  buscar(): Promise<EventoAtivoTvDto | null>;
}

export const EVENTO_ATIVO_PORT = Symbol('EVENTO_ATIVO_PORT');

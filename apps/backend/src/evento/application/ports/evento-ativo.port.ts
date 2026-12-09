import type { Evento } from '../../entities/evento.entity';

export const EVENTO_ATIVO_PORT = Symbol('EVENTO_ATIVO_PORT');

export interface EventoAtivoPort {
  listarEventosComJanelaAberta(instante: Date, limite?: number | null): Promise<Evento[]>;
  listarEventosDoDia(
    inicioDoDia: Date,
    fimDoDia: Date,
    instante: Date,
  ): Promise<Evento[]>;
}

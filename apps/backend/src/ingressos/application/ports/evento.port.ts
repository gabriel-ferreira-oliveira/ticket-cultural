export type StatusEvento =
  | 'NAO_INICIADO'
  | 'EM_ANDAMENTO'
  | 'CONCLUIDO'
  | 'CANCELADO'
  | 'DESABILITADO';

export interface EventoResumo {
  id: string;
  titulo: string;
  inicio: Date;
  fim: Date;
  antecedenciaEmissaoHoras: number;
  toleranciaEmissaoMinutos: number;
  status: StatusEvento;
}

export interface EventoPort {
  buscar(eventoId: string): Promise<EventoResumo | null>;
  listarDisponiveis(agora: Date): Promise<EventoResumo[]>;
}

export const EVENTO_PORT = Symbol('EVENTO_PORT');

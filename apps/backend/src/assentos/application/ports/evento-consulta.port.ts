export interface EventoResumo {
  id: string;
  inicio: Date;
}

export interface EventoConsultaPort {
  buscarEvento(id: string): Promise<EventoResumo | null>;
  listarEventosFuturos(): Promise<EventoResumo[]>;
}

export const EVENTO_CONSULTA_PORT = Symbol('EVENTO_CONSULTA_PORT');

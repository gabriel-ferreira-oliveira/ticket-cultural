import { Evento } from '../../entities/evento.entity';
import {
  EventoConsultaPaginada,
  EventoFilters,
  ResultadoListaEvento,
} from '../../utils/evento.filter.util';
import { EventoInput, UpdateEventoInput } from '../../utils/evento.input.util';

export interface EventoPort {
  criar(eventoInput: EventoInput): Promise<Evento>;
  editar(id: string, eventoInput: UpdateEventoInput): Promise<Evento | null>;
  buscar(id: string): Promise<Evento | null>;
  existeEventoNaData(data: Date, ignorarId?: string): Promise<boolean>;
  listar(whereClause?: EventoFilters): Promise<Evento[]>;
  listarPaginado(
    consulta: EventoConsultaPaginada,
  ): Promise<ResultadoListaEvento>;
  deletar(id: string, version: number): Promise<boolean | null>;
}

export const EVENTO_REPOSITORIO_PORT = Symbol('EVENTO_REPOSITORIO_PORT');

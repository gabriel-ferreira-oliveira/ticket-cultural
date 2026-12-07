import { Evento } from "../../entities/evento.entity";
import { EventoFilters } from "../../utils/evento.filter.util";
import { EventoInput, UpdateEventoInput } from "../../utils/evento.input.util";

export interface EventoPort {
    criar(eventoInput: EventoInput): Promise<Evento | null>;
    editar(id: string, eventoInput: UpdateEventoInput): Promise<Evento | null>;
    buscar(id: string): Promise<Evento | null>;
    listar(whereClause?: EventoFilters): Promise<Evento[]>;
    deletar(id: string, version: number): Promise<boolean | null>;
}
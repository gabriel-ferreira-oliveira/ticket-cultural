import { EventoFilters } from "../../utils/evento.filter.util";
import { EventoPort } from "../ports/evento.port";



export class ListarEventoUseCase {
    constructor(
        private eventoRepo: EventoPort
    ) {}

    async executar(filters: EventoFilters) {
        const eventos = await this.eventoRepo.listar(filters);
        return eventos;
    }
}
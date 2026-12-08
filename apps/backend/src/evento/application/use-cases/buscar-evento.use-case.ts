import { EventoNaoEncontradoError } from "../../domain/errors/evento_nao-encontrado";
import { EventoPort } from "../ports/evento.port";



export class BuscarEventoUseCase {
    constructor(
        private eventoRepo: EventoPort
    ) {}

    async executar(id: string) {
        const evento = await this.eventoRepo.buscar(id);
        if(!evento) {
            throw new EventoNaoEncontradoError();
        }
        return evento;
    }
}
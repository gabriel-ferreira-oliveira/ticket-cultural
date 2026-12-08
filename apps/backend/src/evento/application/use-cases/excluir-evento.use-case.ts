import { EventoNaoEncontradoError } from "../../domain/errors/evento_nao-encontrado";
import { EventoPort } from "../ports/evento.port";
import { HttpStatus } from "@nestjs/common";
import { BusinessException } from "../../../common/exceptions/business.exception";



export class ExcluirEventoUseCase {
    constructor(
        private eventoRepo: EventoPort
    ) {}

    async executar(id: string, version: number) {
        const evento = await this.eventoRepo.buscar(id);
        if(!evento) {
            throw new EventoNaoEncontradoError();
        }
        const excluido = await this.eventoRepo.deletar(id, version);
        if(!excluido) {
            throw new BusinessException(
                'O registro foi alterado por outro usuário. Recarregue e tente novamente.',
                'OPTIMISTIC_LOCK_CONFLICT',
                HttpStatus.CONFLICT,
            );
        }
        return excluido;
    }
}
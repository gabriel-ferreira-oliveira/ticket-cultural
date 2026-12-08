import { HttpStatus } from '@nestjs/common';
import { BusinessException } from '../../../common/exceptions/business.exception';

export class EventoNaoEncontradoError extends BusinessException {
    constructor() {
        super(
            "Evento não foi encontrado",
            'EVENTO_NAO_ENCONTRADO',
            HttpStatus.NOT_FOUND,
        );
        this.name = "EventoNaoEncontradoErro";
    }
}